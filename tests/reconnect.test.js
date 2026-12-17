import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reconnectDelay,retryAfterDelay,shouldResetReconnectAttempt} from '../public/reconnect.js';

test('reconnect delay grows exponentially with bounded jitter', () => {
  assert.equal(reconnectDelay(0, () => 0), 1000);
  assert.equal(reconnectDelay(0, () => 1), 1440);
  assert.equal(reconnectDelay(1, () => 0.5), 2400);
  assert.ok(reconnectDelay(2, () => 0.5) > reconnectDelay(1, () => 0.5));
});

test('reconnect delay is capped and tolerates invalid attempt values', () => {
  assert.equal(reconnectDelay(1000, () => 1), 10000);
  assert.equal(reconnectDelay(-5, () => 0.5), 1200);
  assert.equal(reconnectDelay(1.5, () => 0.5), 1200);
  assert.equal(reconnectDelay(0, () => Number.NaN), 1200);
});

test('short-lived SSE connections do not reset reconnect backoff',()=>{
  assert.equal(shouldResetReconnectAttempt(1000,1001),false);
  assert.equal(shouldResetReconnectAttempt(1000,9999),false);
  assert.equal(shouldResetReconnectAttempt(1000,10999),false);
  assert.equal(shouldResetReconnectAttempt(1000,11000),true);
});

test('stable connection reset rejects invalid and backwards timestamps',()=>{
  assert.equal(shouldResetReconnectAttempt(0,20000),false);
  assert.equal(shouldResetReconnectAttempt(Number.NaN,20000),false);
  assert.equal(shouldResetReconnectAttempt(20000,10000),false);
  assert.equal(shouldResetReconnectAttempt(1000,2000,0),true);
});

test('Retry-After accepts delta-seconds and caps excessive server delays',()=>{
  assert.equal(retryAfterDelay('2',1000),2000);
  assert.equal(retryAfterDelay('0',1000),0);
  assert.equal(retryAfterDelay('3600',1000),30000);
});

test('Retry-After accepts HTTP dates and clamps past dates to zero',()=>{
  const now=Date.parse('Tue, 15 Nov 1994 08:12:00 GMT');
  assert.equal(retryAfterDelay('Tue, 15 Nov 1994 08:12:05 GMT',now),5000);
  assert.equal(retryAfterDelay('Tue, 15 Nov 1994 08:11:55 GMT',now),0);
});

test('Retry-After rejects malformed headers and invalid clock inputs',()=>{
  assert.equal(retryAfterDelay(null,1000),null);
  assert.equal(retryAfterDelay('',1000),null);
  assert.equal(retryAfterDelay('soon',1000),null);
  assert.equal(retryAfterDelay('-5',1000),null);
  assert.equal(retryAfterDelay('2',Number.NaN),null);
  assert.equal(retryAfterDelay('2',1000,-1),null);
});
