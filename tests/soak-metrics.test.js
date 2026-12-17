import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyzeHeapSamples,validateSoakDuration} from '../deploy/soak-metrics.js';

test('post-GC heap trend reports range, drift and slope',()=>{
  const result=analyzeHeapSamples([
    {elapsedMs:0,heapAfterGcMiB:20},
    {elapsedMs:30000,heapAfterGcMiB:21},
    {elapsedMs:60000,heapAfterGcMiB:22}
  ]);
  assert.deepEqual(result,{postGcHeapRangeMiB:2,postGcHeapDriftMiB:2,postGcHeapSlopeMiBPerMinute:2});
});
test('one sample does not invent a heap slope',()=>{
  assert.deepEqual(analyzeHeapSamples([{elapsedMs:0,heapAfterGcMiB:20}]),{
    postGcHeapRangeMiB:0,postGcHeapDriftMiB:0,postGcHeapSlopeMiBPerMinute:null
  });
});
test('empty samples are represented safely',()=>{
  assert.deepEqual(analyzeHeapSamples([]),{
    postGcHeapRangeMiB:0,postGcHeapDriftMiB:0,postGcHeapSlopeMiBPerMinute:null
  });
});
test('invalid heap samples are rejected',()=>{
  assert.throws(()=>analyzeHeapSamples([{elapsedMs:0,heapAfterGcMiB:'20'}]),/Invalid/);
});

test('single-day soak rejects unsupported durations before spawning server',()=>{
  for(const value of [NaN,Infinity,4999,240001,3600000,5000.5,'bad'])assert.throws(()=>validateSoakDuration(value),/Single-day/);
  assert.equal(validateSoakDuration('5000'),5000);
  assert.equal(validateSoakDuration(240000),240000);
});
test('heap trends reject malformed, negative or non-increasing samples',()=>{
  for(const samples of [[null],[{elapsedMs:-1,heapAfterGcMiB:1}],[{elapsedMs:1,heapAfterGcMiB:-1}],[{elapsedMs:1,heapAfterGcMiB:1},{elapsedMs:1,heapAfterGcMiB:2}]])assert.throws(()=>analyzeHeapSamples(samples),/Invalid/);
});
