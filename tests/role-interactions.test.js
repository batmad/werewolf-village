import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advance,eliminate,finish} from '../engine.js';

function room(entries,phase='night'){
  const players=new Map(entries.map(([id,role])=>[id,{
    id,name:id,role,alive:true,potions:{heal:true,poison:true},
    lover:null,huntTarget:null,witchHeal:null,witchPoison:null,info:''
  }]));
  return {players,phase,round:1,actions:new Map(),messages:[],seq:0,winner:null,
    config:{durations:{night:10,day:10,vote:10}}};
}
const player=(r,id)=>r.players.get(id);

test('Hunter shot and Cupid bond cascades resolve before the win condition',()=>{
  const r=room([['w1','wolf'],['w2','wolf'],['h','hunter'],['v','villager'],['x','villager']]);
  player(r,'h').huntTarget='w1';
  player(r,'w1').lover='v';
  player(r,'v').lover='w1';
  r.actions.set('w1','h');
  r.actions.set('w2','h');
  advance(r);
  assert.equal(player(r,'h').alive,false);
  assert.equal(player(r,'w1').alive,false);
  assert.equal(player(r,'v').alive,false);
  assert.equal(r.phase,'end');
  assert.equal(r.winner,'Werewolf');
});

test('a Jester killed by a Hunter shot does not win as a direct-vote elimination',()=>{
  const r=room([['w','wolf'],['h','hunter'],['j','jester'],['v','villager'],['x','villager']],'vote');
  player(r,'h').huntTarget='j';
  r.actions.set('v','h');
  r.actions.set('x','h');
  advance(r);
  assert.equal(player(r,'h').alive,false);
  assert.equal(player(r,'j').alive,false);
  assert.notEqual(r.winner,'Jester');
  assert.equal(r.phase,'night');
});

test('a Jester directly eliminated by plurality wins even when elimination cascades',()=>{
  const r=room([['w','wolf'],['j','jester'],['v','villager'],['x','villager'],['y','villager']],'vote');
  player(r,'j').lover='v';
  player(r,'v').lover='j';
  r.actions.set('w','j');
  r.actions.set('x','j');
  r.actions.set('y','j');
  advance(r);
  assert.equal(player(r,'j').alive,false);
  assert.equal(player(r,'v').alive,false);
  assert.equal(r.phase,'end');
  assert.equal(r.winner,'Jester');
});

test('doctor protection prevents bodyguard sacrifice while Witch poison resolves independently',()=>{
  const r=room([['w','wolf'],['v','villager'],['d','doctor'],['g','bodyguard'],['t','witch']]);
  r.actions.set('w','v');
  r.actions.set('d','v');
  r.actions.set('g','v');
  player(r,'t').witchPoison='w';
  advance(r);
  assert.equal(player(r,'v').alive,true);
  assert.equal(player(r,'g').alive,true);
  assert.equal(player(r,'w').alive,false);
  assert.deepEqual(player(r,'t').potions,{heal:true,poison:false});
  assert.equal(r.messages.filter(m=>m.text.includes('gugur saat melindungi')).length,0);
});
