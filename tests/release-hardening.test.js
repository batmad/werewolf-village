import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm,mkdir,readFile,rename} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import http from 'node:http';
async function server(file,fn,backend="json"){const p=spawn(process.execPath,['server.js'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0',STATE_BACKEND:backend,STATE_FILE:file},stdio:['ignore','pipe','ignore']});try{const [c]=await once(p.stdout,'data');await fn('http://127.0.0.1:'+String(c).match(/listening (\d+)/)[1]);}finally{const done=once(p,'exit');p.kill();await done;}}
const post=(url,body,token)=>fetch(url+'/api/action',{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
test('request byte limit rejects oversized multibyte JSON',()=>server('',async url=>{assert.equal((await post(url,{action:'create',name:'é'.repeat(5000)})).status,413);}));
test('split UTF-8 bytes retain player name',()=>server('',async url=>{const bytes=Buffer.from(JSON.stringify({action:'create',name:'Élodie'}));const split=bytes.indexOf(0xc3)+1;const result=await new Promise((resolve,reject)=>{const req=http.request(url+'/api/action',{method:'POST',headers:{'Content-Type':'application/json','Content-Length':bytes.length}},res=>{let data='';res.on('data',c=>data+=c);res.on('end',()=>resolve(JSON.parse(data)));});req.on('error',reject);req.write(bytes.subarray(0,split));setTimeout(()=>req.end(bytes.subarray(split)),30);});const state=await (await post(url,{action:'state'},result.token)).json();assert.ok(JSON.stringify(state).includes('Élodie'));}));
test('health reports degraded storage and recovers after a successful retry',async()=>{const dir=await mkdtemp(path.join(tmpdir(),'werewolf-health-'));const file=path.join(dir,'sessions.json');try{await server(file,async url=>{assert.equal((await fetch(url+'/health')).status,200);assert.equal((await fetch(url+'/live')).status,200);assert.equal((await fetch(url+'/ready')).status,200);await mkdir(file);assert.equal((await post(url,{action:'create',name:'Host'})).status,500);assert.equal((await fetch(url+'/health')).status,503);assert.equal((await fetch(url+'/ready')).status,503);assert.equal((await fetch(url+'/live')).status,200);await rm(file,{recursive:true});await new Promise(r=>setTimeout(r,1300));const health=await fetch(url+'/health');assert.equal(health.status,200);assert.equal((await health.json()).status,'ready');assert.equal((await (await fetch(url+'/live')).json()).status,'alive');});}finally{await rm(dir,{recursive:true,force:true});}});

test('failed durable join and leave roll back sessions and persisted snapshot',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'werewolf-rollback-'));const file=path.join(dir,'sessions.json');
 try{await server(file,async url=>{
  const host=await (await post(url,{action:'create',name:'Host'})).json();
  const backup=file+'.backup';await rename(file,backup);await mkdir(file);
  assert.equal((await post(url,{action:'join',code:host.code,name:'Guest'})).status,500);
  assert.equal((await post(url,{action:'leave'},host.token)).status,500);
  assert.equal((await post(url,{action:'state'},host.token)).status,200);
  await rm(file,{recursive:true});await rename(backup,file);
  await new Promise(r=>setTimeout(r,1300));
  const saved=JSON.parse(await readFile(file,'utf8'));
  assert.equal(saved.sessions.length,1);assert.equal(saved.rooms[0][1].players.length,1);
  assert.equal((await post(url,{action:'join',code:host.code,name:'Guest'})).status,200);
 });}finally{await rm(dir,{recursive:true,force:true});}
});


test('SQLite write lock rolls back join and leave, recovers durable snapshot',async()=>{
 const {DatabaseSync}=await import('node:sqlite');
 const dir=await mkdtemp(path.join(tmpdir(),'werewolf-sqlite-lock-'));const file=path.join(dir,'sessions.sqlite');
 try{await server(file,async url=>{
  const host=await (await post(url,{action:'create',name:'Host'})).json();
  const db=new DatabaseSync(file);
  try{
   db.exec('BEGIN IMMEDIATE');
   assert.equal((await post(url,{action:'join',code:host.code,name:'Guest'})).status,500);
   assert.equal((await post(url,{action:'leave'},host.token)).status,500);
   assert.equal((await fetch(url+'/health')).status,503);
   assert.equal((await post(url,{action:'state'},host.token)).status,200);
   db.exec('ROLLBACK');
   await new Promise(r=>setTimeout(r,1300));
   assert.equal((await fetch(url+'/health')).status,200);
   const saved=JSON.parse(db.prepare('SELECT payload FROM game_snapshot WHERE id=1').get().payload);
   assert.equal(saved.sessions.length,1);assert.equal(saved.rooms[0][1].players.length,1);
   assert.equal((await post(url,{action:'join',code:host.code,name:'Guest'})).status,200);
   const next=JSON.parse(db.prepare('SELECT payload FROM game_snapshot WHERE id=1').get().payload);
   assert.equal(next.sessions.length,2);
  }finally{db.close();}
 },'sqlite');}finally{await rm(dir,{recursive:true,force:true});}
});
