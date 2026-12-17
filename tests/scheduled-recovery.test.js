import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm,mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){for(let i=0;i<50;i++){if(await fn())return;await sleep(100);}assert.fail('condition timeout');}
test('expired phase remains unpublished while storage fails, commits exactly once after recovery',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'wolf-scheduled-'));const file=path.join(dir,'sessions.json');const backup=file+'.backup';let child,url;
 async function start(){child=spawn(process.execPath,['server.js'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0',STATE_BACKEND:'json',STATE_FILE:file},stdio:['ignore','pipe','ignore']});const [c]=await once(child.stdout,'data');url='http://127.0.0.1:'+String(c).match(/listening (\d+)/)[1];}
 async function stop(){const done=once(child,'exit');child.kill();await done;child=null;}
 const call=(action,body={},token='')=>fetch(url+'/api/action',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action,...body})});
 async function ok(action,body,token){const r=await call(action,body,token);assert.equal(r.status,200);return r.json();}
 try{
  await start();const host=await ok('create',{name:'Host'}),clients=[host];for(let i=1;i<5;i++)clients.push(await ok('join',{name:'P'+i,code:host.code}));for(const c of clients)await ok('ready',{ready:true},c.token);await ok('start',{},host.token);const matchBefore=await Promise.all(clients.map(c=>ok('state',{},c.token)));const matchId=matchBefore[0].matchId;const rolesBefore=matchBefore.map(v=>v.role);assert.ok(matchId);assert.ok(rolesBefore.every(Boolean));await stop();
  const saved=JSON.parse(await readFile(file,'utf8'));saved.rooms[0][1].deadline=Date.now()-1000;await writeFile(file,JSON.stringify(saved));await start();await rename(file,backup);await mkdir(file);
  await until(async()=>(await fetch(url+'/health')).status===503);
  const before=await ok('state',{},host.token);assert.equal(before.phase,'night');assert.equal(before.matchId,matchId);const rolesAfter=await Promise.all(clients.map(c=>ok('state',{},c.token)));assert.deepEqual(rolesAfter.map(v=>v.role),rolesBefore);assert.equal(rolesAfter[0].round,matchBefore[0].round);
  assert.equal((await call('chat',{text:'not committed'},host.token)).status,503);
  assert.equal(JSON.parse(await readFile(backup,'utf8')).rooms[0][1].phase,'night');
  await rm(file,{recursive:true});await rename(backup,file);await until(async()=>(await ok('state',{},host.token)).phase==='day');
  const after=JSON.parse(await readFile(file,'utf8')).rooms[0][1];assert.equal(after.phase,'day');assert.equal(after.seq,saved.rooms[0][1].seq+2);assert.equal((await fetch(url+'/health')).status,200);
 }finally{if(child){await rm(file,{recursive:true,force:true});if(await readFile(backup).then(()=>true).catch(()=>false))await rename(backup,file);await stop();}await rm(dir,{recursive:true,force:true});}
});
