import {test} from 'node:test';
import assert from 'node:assert/strict';
import {finish} from '../engine.js';

function makeRoom(entries){
  const players=new Map(entries.map(([id,role,lover=null])=>[id,{
    id,name:id,role,lover,alive:true,zone:'village',x:0,y:0
  }]));
  return {players,phase:'night',round:2,actions:new Map(),messages:[],seq:0,winner:null,
    config:{durations:{night:10,day:10,vote:10}}};
}

test('Cupid victory requires reciprocal living-player bonds',()=>{
  const room=makeRoom([['a','villager','b'],['b','wolf',null]]);
  assert.equal(finish(room),true);
  assert.equal(room.winner,'Werewolf','one-way bond must not override wolf parity');
});

test('reciprocal Cupid pair wins when exactly the two bonded players remain',()=>{
  const room=makeRoom([['a','villager','b'],['b','wolf','a'],['c','villager']]);
  room.players.get('c').alive=false;
  assert.equal(finish(room),true);
  assert.equal(room.winner,'Pasangan Cupid');
});

test('Cupid pair does not win while a third player remains alive',()=>{
  const room=makeRoom([['a','villager','b'],['b','villager','a'],['c','wolf']]);
  assert.equal(finish(room),false);
  assert.equal(room.winner,null);
});

test('one surviving Cupid partner does not trigger couple victory',()=>{
  const room=makeRoom([['a','villager','b'],['b','wolf','a'],['c','villager']]);
  room.players.get('b').alive=false;
  assert.equal(finish(room),true);
  assert.equal(room.winner,'Warga');
});
