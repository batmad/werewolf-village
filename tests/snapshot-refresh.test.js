import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nextViewChangeAt} from '../snapshot.js';

test('next view refresh is bounded by the next online expiry',()=>{
  const r={phase:'night',players:new Map([
    ['a',{last:1000,alive:true}],
    ['b',{last:5000,alive:true}]
  ])};
  assert.equal(nextViewChangeAt(r,10000),26000);
});

test('next view refresh includes daytime emote expiry',()=>{
  const r={phase:'day',players:new Map([
    ['a',{last:0,alive:true,emote:{until:12500}}],
    ['b',{last:0,alive:true,emote:{until:14000}}]
  ])};
  assert.equal(nextViewChangeAt(r,10000),12500);
});

test('expired emotes and already-offline players do not schedule useless refreshes',()=>{
  const r={phase:'day',players:new Map([
    ['a',{last:1000,alive:true,emote:{until:9000}}],
    ['b',{last:2000,alive:false,emote:{until:15000}}]
  ])};
  assert.equal(nextViewChangeAt(r,30000),Infinity);
});
