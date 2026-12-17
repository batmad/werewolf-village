import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSseAttempt} from '../public/sse-connection.js';
test('stalled SSE handshake aborts only the attempt',async()=>{
 const parent=new AbortController();const attempt=createSseAttempt(parent.signal,10);
 await new Promise(resolve=>attempt.signal.addEventListener('abort',resolve,{once:true}));
 assert.match(attempt.signal.reason.message,/handshake timeout/);assert.equal(parent.signal.aborted,false);attempt.close();
});
test('successful handshake disables deadline while retaining session cancellation',async()=>{
 const parent=new AbortController();const attempt=createSseAttempt(parent.signal,10);attempt.connected();
 await new Promise(r=>setTimeout(r,30));assert.equal(attempt.signal.aborted,false);
 parent.abort();assert.equal(attempt.signal.aborted,true);attempt.close();
});
test('already canceled session cannot open a new attempt',()=>{
 const parent=new AbortController();parent.abort();const attempt=createSseAttempt(parent.signal);assert.equal(attempt.signal.aborted,true);attempt.close();
});
