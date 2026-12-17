import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

async function startServer(){
 const child=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0',STATE_FILE:''},stdio:['ignore','pipe','inherit']});
 let output='';
 const ready=new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error(`server startup timeout: ${output}`)),5000);
  child.stdout.on('data',chunk=>{output+=chunk.toString();const match=output.match(/listening\s+(\d+)/i);if(match){clearTimeout(timer);resolve(Number(match[1]));}});
  child.once('error',error=>{clearTimeout(timer);reject(error);});
  child.once('exit',code=>{if(!output.match(/listening\s+\d+/i)){clearTimeout(timer);reject(new Error(`server exited ${code}: ${output}`));}});
 });
 const port=await ready;
 return {child,url:`http://127.0.0.1:${port}`};
}

test('room configuration rejects malformed objects and invalid role counts',async t=>{
 const server=await startServer();t.after(()=>server.child.kill());
 async function create(config){return fetch(`${server.url}/api/action`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'create',name:'ConfigTester',config})});}
 for(const config of [null,[],{villager:-1,wolf:1},{villager:1.5,wolf:1},{villager:2,wolf:0},{villager:1,wolf:3},{villager:2,wolf:1,cupid:2},{villager:2,wolf:1,witch:2},{villager:2,wolf:1,jester:2}]){
  const response=await create(config);assert.equal(response.status,400,JSON.stringify(config));
 }
});

test('room configuration enforces player and timer boundaries',async t=>{
 const server=await startServer();t.after(()=>server.child.kill());
 async function create(config){return fetch(`${server.url}/api/action`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'create',name:'BoundaryTester',config})});}
 const valid=await create({villager:4,wolf:1,night:10,day:300,vote:10});assert.equal(valid.status,200);
 for(const config of [
  {villager:3,wolf:1,night:9},
  {villager:3,wolf:1,day:301},
  {villager:3,wolf:1,vote:1},
  {villager:14,wolf:1},
  {villager:1,wolf:1}
 ]){const response=await create(config);assert.equal(response.status,400,JSON.stringify(config));}
});


test('room configuration rejects coerced role and timer values',async t=>{
 const server=await startServer();t.after(()=>server.child.kill());
 async function create(config){return fetch(`${server.url}/api/action`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'create',name:'StrictConfigTester',config})});}
 const invalid=[
  {villager:'4',wolf:1,seer:0,doctor:0},
  {villager:4,wolf:true,seer:0,doctor:0},
  {villager:4,wolf:1,seer:null,doctor:0},
  {villager:4,wolf:1,seer:0,doctor:0,night:'60'},
  {villager:4,wolf:1,seer:0,doctor:0,day:true},
  {villager:4,wolf:1,seer:0,doctor:0,vote:null}
 ];
 for(const config of invalid){const response=await create(config);assert.equal(response.status,400,JSON.stringify(config));}
 const valid=await create({villager:4,wolf:1,seer:0,doctor:0,night:60,day:120,vote:30});
 assert.equal(valid.status,200);
});
