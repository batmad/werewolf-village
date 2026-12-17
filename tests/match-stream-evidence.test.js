import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatchStreamEvidence} from '../deploy/match-stream-evidence.js';
test('requires terminal and subsequent reset from every player, per match',()=>{
 const e=createMatchStreamEvidence(['a','b']);
 const end={phase:'end',matchId:'m'},lobby={phase:'lobby',matchId:null};
 e.observe('a',lobby);for(const id of ['a','b'])e.observe(id,{phase:'night',matchId:'m'});e.observe('a',end);e.observe('b',end);
 assert.equal(e.terminal('m'),true);assert.equal(e.complete('m'),false);
 e.observe('a',lobby);e.observe('unknown',lobby);assert.equal(e.complete('m'),false);
 e.observe('b',lobby);assert.equal(e.complete('m'),true);assert.equal(e.complete('other'),false);
 e.release('m');assert.equal(e.complete('m'),false);
});

test('rejects missing active frames and invalid player sets',()=>{
 assert.throws(()=>createMatchStreamEvidence([]));assert.throws(()=>createMatchStreamEvidence(['a','a']));
 const e=createMatchStreamEvidence(['a']);e.observe('a',{phase:'end',matchId:'m'});e.observe('a',{phase:'lobby',matchId:null});assert.equal(e.complete('m'),false);
});
