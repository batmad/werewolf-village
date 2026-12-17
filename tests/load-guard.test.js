import {test} from 'node:test';
import assert from 'node:assert/strict';
import {roomAdmissionAttempts,assertRoomLoadWithinLimit} from '../deploy/load-guard.js';

test('room admission attempts count one create plus remaining joins per room',()=>{
  assert.equal(roomAdmissionAttempts(4,10),40);
  assert.equal(roomAdmissionAttempts(3,10),30);
});
test('the harness permits exactly forty actual room admissions',()=>{
  assert.equal(assertRoomLoadWithinLimit(4,10),40);
});
test('the harness rejects loads above the server admission limit',()=>{
  assert.throws(()=>assertRoomLoadWithinLimit(4,11),/44 room admissions; limit is 40/);
});
test('invalid dimensions are rejected',()=>{
  assert.throws(()=>roomAdmissionAttempts(0,10),/Invalid/);
  assert.throws(()=>roomAdmissionAttempts(2,1),/Invalid/);
});
