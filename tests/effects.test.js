import {test} from 'node:test';
import assert from 'node:assert/strict';
import {visualTransition} from '../public/effects.js';

const base = {code:'ABC123',me:'p1',matchId:'m1',phase:'night',players:[{id:'p1',alive:true},{id:'p2',alive:true}],winner:null};

test('phase transition is emitted once for the same match',()=>{
  assert.deepEqual(visualTransition(base,{...base,phase:'day'}),{phase:'day',phaseChanged:true,matchChanged:false,eliminatedIds:[],winnerChanged:false});
  assert.equal(visualTransition(base,{...base}).phaseChanged,false);
});

test('newly eliminated players are identified without exposing role data',()=>{
  const next={...base,players:[{id:'p1',alive:true},{id:'p2',alive:false,role:'wolf'}]};
  assert.deepEqual(visualTransition(base,next).eliminatedIds,['p2']);
});

test('match changes suppress stale elimination and phase effects',()=>{
  const next={...base,matchId:'m2',phase:'lobby',players:[{id:'p1',alive:true},{id:'p2',alive:false}]};
  const result=visualTransition(base,next);
  assert.equal(result.matchChanged,true);
  assert.equal(result.phaseChanged,false);
  assert.deepEqual(result.eliminatedIds,[]);
});

test('winner feedback only fires on first end-phase snapshot',()=>{
  const ended={...base,phase:'end',winner:'Village'};
  assert.equal(visualTransition(base,ended).winnerChanged,true);
  assert.equal(visualTransition(ended,{...ended}).winnerChanged,false);
});

test('unknown phases fall back safely',()=>{
  assert.equal(visualTransition(null,{phase:'unexpected'}).phase,'lobby');
});
