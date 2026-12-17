import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSseParser} from '../public/sse-parser.js';

test('SSE parser handles LF, CRLF and CR delimiters',()=>{
  for(const ending of ['\n','\r\n','\r']){
    const events=[];
    const parser=createSseParser(event=>events.push(event));
    parser.push(`data: {"ok":true}${ending}${ending}`);
    parser.end();
    assert.deepEqual(events,[{event:'message',data:'{"ok":true}'}]);
  }
});

test('SSE parser handles delimiters split across arbitrary network chunks',()=>{
  const events=[];
  const parser=createSseParser(event=>events.push(event));
  for(const chunk of ['event: rep','laced\r','\ndata: {','}\r','\n\r','\n']) parser.push(chunk);
  parser.end();
  assert.deepEqual(events,[{event:'replaced',data:'{}'}]);
});

test('SSE parser joins multiple data fields and ignores comments and unknown fields',()=>{
  const events=[];
  const parser=createSseParser(event=>events.push(event));
  parser.push(': heartbeat\r\nid: 7\r\nevent: message\r\ndata: first\r\ndata: second\r\nretry: 1000\r\n\r\n');
  assert.deepEqual(events,[{event:'message',data:'first\nsecond'}]);
});

test('SSE parser does not dispatch incomplete frames and can reset cleanly',()=>{
  const events=[];
  const parser=createSseParser(event=>events.push(event));
  parser.push('data: incomplete');
  assert.deepEqual(events,[]);
  parser.reset();
  parser.push('data: complete\n\n');
  assert.deepEqual(events,[{event:'message',data:'complete'}]);
});

test('SSE parser rejects invalid callback and chunk types',()=>{
  assert.throws(()=>createSseParser(null),/onEvent/);
  const parser=createSseParser(()=>{});
  assert.throws(()=>parser.push(new Uint8Array()),/chunk/);
});

test('SSE parser bounds unterminated lines to prevent unbounded buffering',()=>{
  const parser=createSseParser(()=>{}, {maxLineLength:8,maxEventLength:32});
  assert.throws(()=>parser.push('data: 12345'),/line exceeds/);
});

test('SSE parser bounds accumulated event data across many valid lines',()=>{
  const parser=createSseParser(()=>{}, {maxLineLength:32,maxEventLength:8});
  assert.throws(()=>parser.push('data: 1234\ndata: 5678\n'),/event exceeds/);
});

test('SSE parser validates configured resource limits',()=>{
  assert.throws(()=>createSseParser(()=>{}, {maxLineLength:0}),/limits/);
  assert.throws(()=>createSseParser(()=>{}, {maxEventLength:1.5}),/limits/);
});

test('EOF discards incomplete CR-terminated event and clears parser state',()=>{
 const events=[];const parser=createSseParser(e=>events.push(e));
 parser.push('data: unfinished\r');parser.end();assert.deepEqual(events,[]);
 parser.push('data: fresh\n\n');assert.deepEqual(events,[{event:'message',data:'fresh'}]);
});

 test('exact line limit permits fragmented CRLF delimiter',()=>{
 const events=[];const parser=createSseParser(e=>events.push(e),{maxLineLength:8});
 parser.push('data: ab\r');parser.push('\n\r');parser.push('\n');
 assert.deepEqual(events,[{event:'message',data:'ab'}]);
 });

 test('CR-only blank line dispatches immediately without waiting for another packet',()=>{
 const events=[];const parser=createSseParser(e=>events.push(e));
 parser.push('data: live\r\r');assert.deepEqual(events,[{event:'message',data:'live'}]);
 parser.push('\n');parser.push('data: next\r');parser.push('');parser.push('\n\r');
 assert.deepEqual(events,[{event:'message',data:'live'},{event:'message',data:'next'}]);
 });

test('SSE parser bounds empty data fields independently of character limits',()=>{
 const parser=createSseParser(()=>{}, {maxDataFields:2});
 parser.push('data:\ndata:\n');
 assert.throws(()=>parser.push('data:\n'),/data field limit/);
});
test('SSE parser resets data field budget after dispatch',()=>{
 const events=[];const parser=createSseParser(e=>events.push(e),{maxDataFields:1});
 parser.push('data: one\n\ndata: two\n\n');
 assert.deepEqual(events.map(e=>e.data),['one','two']);
 assert.throws(()=>createSseParser(()=>{},{maxDataFields:0}),/limits/);
});
