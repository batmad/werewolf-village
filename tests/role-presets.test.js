import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ROLE_PRESETS,presetCounts} from '../public/presets.js';

const roles=['villager','wolf','seer','doctor','witch','hunter','bodyguard','cupid','jester'];

test('all built-in presets have complete non-negative integer role counts',()=>{
  for(const [key,preset] of Object.entries(ROLE_PRESETS)){
    assert.equal(Object.keys(preset.counts).sort().join(','),[...roles].sort().join(','));
    for(const value of Object.values(preset.counts))assert.ok(Number.isSafeInteger(value)&&value>=0);
    assert.ok(preset.label.length>0);
  }
});

test('classic, standard and expanded presets match supported lobby sizes',()=>{
  assert.equal(Object.values(presetCounts('classic5')).reduce((a,b)=>a+b,0),5);
  assert.equal(Object.values(presetCounts('standard8')).reduce((a,b)=>a+b,0),8);
  assert.equal(Object.values(presetCounts('expanded12')).reduce((a,b)=>a+b,0),12);
});

test('every preset keeps werewolves below half of the lobby',()=>{
  for(const preset of Object.values(ROLE_PRESETS)){
    const total=Object.values(preset.counts).reduce((a,b)=>a+b,0);
    assert.ok(preset.counts.wolf>=1&&preset.counts.wolf*2<total);
  }
});

test('presetCounts returns a defensive copy and rejects unknown presets',()=>{
  const counts=presetCounts('classic5');
  counts.wolf=99;
  assert.equal(ROLE_PRESETS.classic5.counts.wolf,1);
  assert.throws(()=>presetCounts('unknown'),/Preset/);
});

test('prototype names cannot resolve to a role preset',()=>{
  for(const name of ['constructor','toString','__proto__']) assert.throws(()=>presetCounts(name),/Preset/);
});

import {validateLobbyConfig} from '../public/lobby-validation.js';
test('maximum capacity preset includes all nine roles and passes authoritative validation',()=>{
 const counts=presetCounts('complete15');
 assert.equal(Object.values(counts).reduce((a,b)=>a+b,0),15);
 assert.ok(Object.values(counts).every(n=>n>0));
 assert.equal(validateLobbyConfig(counts).valid,true);
});
test('all presets pass the same server validator',()=>{
 for(const key of Object.keys(ROLE_PRESETS))assert.equal(validateLobbyConfig(presetCounts(key)).valid,true,key);
});
