import {test} from 'node:test';
import assert from 'node:assert/strict';
import {targetsForAction,actionTargetMode} from '../public/targeting.js';

const players=[
 {id:'host',alive:true},{id:'wolf',alive:true},{id:'villager',alive:true},
 {id:'dead',alive:false}
];
const state={me:'host',players,wolfTeam:['host','wolf'],alive:true,phase:'night',round:1,role:'seer',potions:{heal:true,poison:true}};

test('voting, seer, bodyguard and hunter cannot target self or eliminated players',()=>{
 for(const action of ['vote','seer','bodyguard','hunter']){
  assert.deepEqual(targetsForAction(state,action).map(p=>p.id),['wolf','villager']);
 }
});

test('werewolves cannot target their own team or eliminated players',()=>{
 assert.deepEqual(targetsForAction(state,'wolf').map(p=>p.id),['villager']);
});

test('doctor, witch and Cupid retain their supported living-player target set',()=>{
 for(const action of ['doctor','witch-heal','witch-poison','cupid']){
  assert.deepEqual(targetsForAction(state,action).map(p=>p.id),['host','wolf','villager']);
 }
});

test('unknown actions fail closed with no targets',()=>{
 assert.deepEqual(targetsForAction(state,'unknown'),[]);
});

test('action mode follows role and phase eligibility',()=>{
 assert.equal(actionTargetMode(state),'seer');
 assert.equal(actionTargetMode({...state,role:'cupid'}),'cupid');
 assert.equal(actionTargetMode({...state,role:'cupid',round:2}),null);
 assert.equal(actionTargetMode({...state,role:'hunter',phase:'day'}),'hunter');
 assert.equal(actionTargetMode({...state,alive:false}),null);
 assert.equal(actionTargetMode({...state,phase:'end'}),null);
});

test('witch with both potions spent has no remaining action mode',()=>{
 assert.equal(actionTargetMode({...state,role:'witch',potions:{heal:false,poison:false}}),null);
});
