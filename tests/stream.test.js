import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nextPacket,heartbeatPacket,snapshotRefreshDue} from '../stream.js';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
test('snapshot deduplication preserves changes and heartbeat',()=>{
 const s={};const a={phase:'day',players:[{x:4}],privateInfo:'secret'};
 assert.match(nextPacket(s,a,0),/^data: /);
 for(let t=150;t<10000;t+=150) assert.equal(nextPacket(s,a,t),null);
 assert.equal(nextPacket(s,a,10000),': heartbeat\n\n');
 assert.match(nextPacket(s,{...a,phase:'vote'},10001),/"phase":"vote"/);
 assert.equal(nextPacket(s,{...a,phase:'vote'},10002),null);
 const other={};assert.match(nextPacket(other,{...a,privateInfo:'different'},10002),/different/);
});
test('live SSE suppresses identical snapshots and delivers changed state',{timeout:5000},async()=>{
 const p=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0',STATE_FILE:''},stdio:['ignore','pipe','inherit']});let reader;
 try {
 const [chunk]=await once(p.stdout,'data');const base='http://127.0.0.1:'+String(chunk).match(/listening (\d+)/)[1];
 const call=async(action,data={},token='')=>{const r=await fetch(base+'/api/action',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action,...data})});assert.equal(r.status,200);return r.json();};
 const h=await call('create',{name:'Host'});const res=await fetch(base+'/api/events',{headers:{Authorization:'Bearer '+h.token}});reader=res.body.getReader();const dec=new TextDecoder();let buf='';
 while(!buf.includes('data: ')){const v=await reader.read();assert.ok(!v.done);buf+=dec.decode(v.value,{stream:true});}
 const pending=reader.read();const idle=await Promise.race([pending.then(()=>false),new Promise(r=>setTimeout(()=>r(true),650))]);assert.equal(idle,true);
 await call('ready',{ready:true},h.token);const packet=await pending;assert.match(dec.decode(packet.value),/"ready":true/);
 }finally{if(reader)await reader.cancel();p.kill();}
});


test('heartbeat-only path avoids snapshot work and preserves heartbeat cadence',()=>{
 const stream={lastSentAt:1000};
 assert.equal(heartbeatPacket(stream,5000),null);
 assert.equal(stream.lastSentAt,1000);
 assert.equal(heartbeatPacket(stream,11000),': heartbeat\n\n');
 assert.equal(stream.lastSentAt,11000);
 assert.equal(heartbeatPacket(stream,12000),null);
});


test('snapshot refresh is skipped until revision or timed boundary changes',()=>{
 const stream={revision:4,refreshAt:5000};
 assert.equal(snapshotRefreshDue(stream,4,4999),false);
 assert.equal(snapshotRefreshDue(stream,5,4999),true);
 assert.equal(snapshotRefreshDue(stream,4,5000),true);
});


test('heartbeat-only packet uses valid SSE line endings',()=>{
 const stream={lastSentAt:0};
 const packet=heartbeatPacket(stream,10000);
 assert.equal(packet,': heartbeat\n\n');
 assert.equal(packet.endsWith('\n\n'),true);
 assert.equal(packet.includes('\\n'),false);
});
