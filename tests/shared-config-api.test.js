import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';

test('server uses the shared lobby validator for create and configure',async t=>{
  const child=spawn(process.execPath,['server.js'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0',STATE_BACKEND:'json',STATE_FILE:''},stdio:['ignore','pipe','inherit']});
  t.after(()=>{if(child.exitCode===null)child.kill();});
  let output='';
  const port=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('startup timeout: '+output)),5000);
    child.stdout.on('data',chunk=>{output+=chunk.toString();const m=output.match(/listening\s+(\d+)/i);if(m){clearTimeout(timer);resolve(Number(m[1]));}});
    child.once('error',e=>{clearTimeout(timer);reject(e);});
    child.once('exit',code=>{clearTimeout(timer);reject(new Error(`server exited ${code}: ${output}`));});
  });
  const url=`http://127.0.0.1:${port}/api/action`;
  const post=async(body,token='')=>{const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json',authorization:token?`Bearer ${token}`:''},body:JSON.stringify(body)});return {status:r.status,body:await r.json()};};
  const created=await post({action:'create',name:'Host'});
  assert.equal(created.status,200);
  const token=created.body.token;
  const initial=await post({action:'state'},token);
  assert.deepEqual(initial.body.config.counts,{villager:2,wolf:1,seer:1,doctor:1,witch:0,hunter:0,bodyguard:0,cupid:0,jester:0});
  for(const config of [
    {counts:null}, {counts:[]}, {durations:false}, {durations:"bad"},
    {villager:4,wolf:0,seer:1,doctor:1},
    {villager:2,wolf:4,seer:1,doctor:1},
    {villager:2,wolf:1,seer:1,doctor:1,witch:2},
    {villager:2,wolf:1,seer:1,doctor:1,night:9},
    {villager:2,wolf:1,seer:1,doctor:1,day:301}
  ]) assert.equal((await post({action:'configure',config},token)).status,400);
  const afterInvalid=await post({action:'state'},token);
  assert.deepEqual(afterInvalid.body.config,initial.body.config,'invalid settings must not mutate room configuration');
  const valid=await post({action:'configure',config:{villager:3,wolf:1,seer:1,doctor:1,night:45,day:90,vote:20}},token);
  assert.equal(valid.status,200);
  assert.equal(valid.body.config.n,6);
  assert.equal(valid.body.config.durations.night,45);
  assert.equal(valid.body.config.durations.day,90);
  assert.equal(valid.body.config.durations.vote,20);
});

test('non-host cannot use shared configuration to alter a room',async t=>{
  const child=spawn(process.execPath,['server.js'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0',STATE_BACKEND:'json',STATE_FILE:''},stdio:['ignore','pipe','inherit']});
  t.after(()=>{if(child.exitCode===null)child.kill();});
  let output='';
  const port=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('startup timeout: '+output)),5000);
    child.stdout.on('data',chunk=>{output+=chunk.toString();const m=output.match(/listening\s+(\d+)/i);if(m){clearTimeout(timer);resolve(Number(m[1]));}});
    child.once('error',e=>{clearTimeout(timer);reject(e);});
    child.once('exit',code=>{clearTimeout(timer);reject(new Error(`server exited ${code}: ${output}`));});
  });
  const url=`http://127.0.0.1:${port}/api/action`;
  const post=async(body,token='')=>{const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json',authorization:token?`Bearer ${token}`:''},body:JSON.stringify(body)});return {status:r.status,body:await r.json()};};
  const host=(await post({action:'create',name:'Host'})).body;
  const guest=(await post({action:'join',name:'Guest',code:host.code})).body;
  assert.equal((await post({action:'configure',config:{villager:3,wolf:1,seer:1,doctor:1},},guest.token)).status,400);
});
