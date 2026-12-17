import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advance,eliminate,finish,plurality} from '../engine.js';

function player(id,role='villager',extra={}) {
  return {id,name:id,role,alive:true,lover:null,zone:'village',x:100,y:100,info:'',potions:{heal:true,poison:true},...extra};
}
function room(players,phase='night',actions= new Map()) {
  return {players:new Map(players.map(p=>[p.id,p])),actions,phase,round:1,deadline:0,winner:null,seq:0,messages:[],config:{durations:{night:60,day:120,vote:30}}};
}

test('plurality returns the unique highest target and ignores empty votes',()=>{
  assert.equal(plurality(['a','b','a',null,'']), 'a');
  assert.equal(plurality([]),null);
  assert.equal(plurality([null,'']),null);
});

test('plurality returns null for a tie instead of depending on insertion order',()=>{
  assert.equal(plurality(['a','b']),null);
  assert.equal(plurality(['a','b','a','b','c']),null);
});

test('finish declares villagers the winner when no living werewolves remain',()=>{
  const r=room([player('a'),player('b','seer')],'day');
  assert.equal(finish(r),true);
  assert.equal(r.phase,'end');
  assert.equal(r.winner,'Warga');
});

test('finish declares werewolves the winner at parity',()=>{
  const r=room([player('w','wolf'),player('v','villager')],'day');
  assert.equal(finish(r),true);
  assert.equal(r.winner,'Werewolf');
});

test('finish declares the Cupid pair the winner when they are the last two alive',()=>{
  const a=player('a');const b=player('b');a.lover='b';b.lover='a';
  const r=room([a,b],'day');
  assert.equal(finish(r),true);
  assert.equal(r.winner,'Pasangan Cupid');
});

test('eliminating a Hunter also resolves their valid final target exactly once',()=>{
  const hunter=player('h','hunter',{huntTarget:'v'});
  const victim=player('v');
  const r=room([hunter,victim],'day');
  eliminate(r,hunter,'gugur.');
  assert.equal(hunter.alive,false);
  assert.equal(victim.alive,false);
  assert.equal(r.messages.length,2);
});

test('eliminating one Cupid partner cascades to the living partner exactly once',()=>{
  const a=player('a');const b=player('b');a.lover='b';b.lover='a';
  const r=room([a,b],'day');
  eliminate(r,a,'gugur.');
  assert.equal(a.alive,false);
  assert.equal(b.alive,false);
  assert.equal(r.messages.length,2);
});

test('night resolution respects doctor protection and advances to day',()=>{
  const wolf=player('w','wolf');
  const victim=player('v');
  const doctor=player('d','doctor');
  const r=room([wolf,victim,doctor],'night',new Map([['w','v'],['d','v']]));
  advance(r);
  assert.equal(victim.alive,true);
  assert.equal(r.phase,'day');
  assert.ok(r.messages.some(m=>m.text.includes('Tidak ada korban')));
});

test('night resolution publishes seer result only to the seer player state',()=>{
  const wolf=player('w','wolf');
  const seer=player('s','seer');
  const villager=player('v');
  const r=room([wolf,seer,villager],'night',new Map([['w','v'],['s','w']]));
  advance(r);
  assert.equal(seer.info,'w: Werewolf');
  assert.equal(villager.info,'');
});
