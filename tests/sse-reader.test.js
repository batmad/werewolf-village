import {test} from 'node:test';
import assert from 'node:assert/strict';
import {consumeSse} from '../public/sse-reader.js';
const enc=new TextEncoder();
test('SSE reader releases lock after normal EOF and handles split UTF-8',async()=>{
 const bytes=enc.encode('data: é\n\n');const events=[];
 const body=new ReadableStream({start(c){c.enqueue(bytes.slice(0,7));c.enqueue(bytes.slice(7));c.close();}});
 await consumeSse(body,new AbortController().signal,e=>events.push(e));
 assert.deepEqual(events,[{event:'message',data:'é'}]);assert.equal(body.locked,false);
});
test('SSE reader cancels upstream on render failure',async()=>{
 let canceled=0;const body=new ReadableStream({start(c){c.enqueue(enc.encode('data: {}\n\n'));},cancel(){canceled++;}});
 await assert.rejects(consumeSse(body,new AbortController().signal,()=>{throw Error('render failed');}),/render failed/);
 assert.equal(canceled,1);assert.equal(body.locked,false);
});
test('SSE reader ignores messages following takeover in same chunk',async()=>{
 const ctl=new AbortController();const events=[];let canceled=0;
 const body=new ReadableStream({start(c){c.enqueue(enc.encode('event: replaced\ndata: {}\n\ndata: stale\n\n'));},cancel(){canceled++;}});
 await consumeSse(body,ctl.signal,e=>{events.push(e.event);ctl.abort();});
 assert.deepEqual(events,['replaced']);assert.equal(canceled,1);assert.equal(body.locked,false);
});
test('SSE reader abort interrupts a pending read',async()=>{
 const ctl=new AbortController();let canceled=0;const body=new ReadableStream({cancel(){canceled++;}});
 const task=consumeSse(body,ctl.signal,()=>assert.fail('unexpected event'));ctl.abort();await task;
 assert.equal(canceled,1);assert.equal(body.locked,false);
});

test('SSE abort releases reader even if upstream cancellation never settles',async()=>{
 const ctl=new AbortController();let canceled=0;
 const body=new ReadableStream({cancel(){canceled++;return new Promise(()=>{});}});
 const task=consumeSse(body,ctl.signal,()=>assert.fail('unexpected event'));
 ctl.abort();
 await Promise.race([task,new Promise((_,reject)=>{const t=setTimeout(()=>reject(Error('reader hung')),250);t.unref();})]);
 assert.equal(canceled,1);assert.equal(body.locked,false);
});
test('already aborted SSE releases reader without waiting on upstream cleanup',async()=>{
 const ctl=new AbortController();ctl.abort();let canceled=0;
 const body=new ReadableStream({cancel(){canceled++;return new Promise(()=>{});}});
 await consumeSse(body,ctl.signal,()=>assert.fail('unexpected event'));
 assert.equal(canceled,1);assert.equal(body.locked,false);
});

test('silent SSE stream times out and releases reader even with stalled upstream cleanup',async()=>{
 let canceled=0;const body=new ReadableStream({cancel(){canceled++;return new Promise(()=>{});}});
 await assert.rejects(consumeSse(body,new AbortController().signal,()=>assert.fail(),()=>{},20),/SSE idle timeout/);
 assert.equal(canceled,1);assert.equal(body.locked,false);
});
test('heartbeat comments renew idle deadline without dispatching messages',async()=>{
 let timer;const body=new ReadableStream({start(c){let n=0;timer=setInterval(()=>{c.enqueue(enc.encode(': heartbeat\n\n'));if(++n===4){clearInterval(timer);c.close();}},10);},cancel(){clearInterval(timer);}});
 let chunks=0;await consumeSse(body,new AbortController().signal,()=>assert.fail(),()=>chunks++,100);
 assert.equal(chunks,4);assert.equal(body.locked,false);
});
