import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateLobbyConfig} from '../public/lobby-validation.js';

const valid={villager:2,wolf:1,seer:1,doctor:1,witch:0,hunter:0,bodyguard:0,cupid:0,jester:0,night:60,day:120,vote:30};

test('accepts the default five-player role setup and valid timers',()=>{
  const result=validateLobbyConfig(valid);
  assert.equal(result.valid,true);
  assert.equal(result.total,5);
  assert.equal(result.wolves,1);
  assert.deepEqual(result.errors,[]);
});

test('accepts all built-in lobby presets and the maximum supported capacity',()=>{
  for(const counts of [
    {villager:2,wolf:1,seer:1,doctor:1,witch:0,hunter:0,bodyguard:0,cupid:0,jester:0},
    {villager:3,wolf:2,seer:1,doctor:1,witch:1,hunter:0,bodyguard:0,cupid:0,jester:0},
    {villager:5,wolf:3,seer:1,doctor:1,witch:1,hunter:1,bodyguard:0,cupid:0,jester:0}
  ]) assert.equal(validateLobbyConfig({...counts,night:60,day:120,vote:30}).valid,true);
});

test('rejects fewer than five or more than fifteen players',()=>{
  assert.ok(validateLobbyConfig({...valid,villager:1}).errors.some(x=>x.includes('5–15')));
  assert.ok(validateLobbyConfig({...valid,villager:13}).errors.some(x=>x.includes('5–15')));
});

test('rejects zero wolves and wolf parity or majority',()=>{
  assert.ok(validateLobbyConfig({...valid,wolf:0}).errors.some(x=>x.includes('Werewolf')));
  assert.ok(validateLobbyConfig({...valid,wolf:4}).errors.some(x=>x.includes('Werewolf')));
});

test('rejects invalid role counts and duplicate singleton roles',()=>{
  assert.ok(validateLobbyConfig({...valid,villager:-1}).errors.some(x=>x.includes('bilangan bulat')));
  assert.ok(validateLobbyConfig({...valid,witch:2}).errors.some(x=>x.includes('witch maksimal')));
  assert.ok(validateLobbyConfig({...valid,cupid:2}).errors.some(x=>x.includes('cupid maksimal')));
  assert.ok(validateLobbyConfig({...valid,jester:2}).errors.some(x=>x.includes('jester maksimal')));
});

test('rejects timers outside server-supported bounds',()=>{
  assert.ok(validateLobbyConfig({...valid,night:9}).errors.some(x=>x.includes('night')));
  assert.ok(validateLobbyConfig({...valid,day:301}).errors.some(x=>x.includes('day')));
  assert.ok(validateLobbyConfig({...valid,vote:10.5}).errors.some(x=>x.includes('vote')));
});

test('fills omitted settings from defaults and rejects supplied non-integer values',()=>{
  const {villager,...partial}=valid;
  assert.equal(validateLobbyConfig(partial).valid,true);
  assert.equal(validateLobbyConfig({...valid,wolf:'1'}).valid,false);
});

test('does not mutate caller configuration',()=>{
  const input={...valid};
  validateLobbyConfig(input);
  assert.deepEqual(input,valid);
});


test('shared normalization supplies the same defaults used by room creation',()=>{
  const result=validateLobbyConfig({});
  assert.equal(result.valid,true);
  assert.equal(result.total,5);
  assert.deepEqual(result.config.counts,{villager:2,wolf:1,seer:1,doctor:1,witch:0,hunter:0,bodyguard:0,cupid:0,jester:0});
  assert.deepEqual(result.config.durations,{night:60,day:120,vote:30});
});

test('shared normalization accepts the server room configuration shape',()=>{
  const result=validateLobbyConfig({counts:{villager:3,wolf:1,seer:1,doctor:1},durations:{night:45,day:90,vote:20}});
  assert.equal(result.valid,true);
  assert.equal(result.total,6);
  assert.deepEqual(result.config.durations,{night:45,day:90,vote:20});
});

test('shared normalization rejects null, arrays and non-object configuration',()=>{
  for(const input of [null,[],42,'bad']) assert.equal(validateLobbyConfig(input).valid,false);
});

test('shared normalization rejects invalid supplied values rather than replacing them with defaults',()=>{
  assert.equal(validateLobbyConfig({wolf:'1'}).valid,false);
  assert.equal(validateLobbyConfig({night:0}).valid,false);
});

test('rejects malformed supplied nested configuration instead of silently using defaults',()=>{
  for(const field of ['counts','durations'])for(const value of [null,[],false,42,'bad']){
    assert.equal(validateLobbyConfig({[field]:value}).valid,false,`${field}: ${JSON.stringify(value)}`);
  }
});

test('cleared numeric inputs must not silently become zero',()=>{
 assert.equal(validateLobbyConfig({witch:NaN}).valid,false);
 assert.equal(validateLobbyConfig({witch:null}).valid,false);
});
