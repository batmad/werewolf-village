import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import {openStorage} from '../storage.js';
import {backupState} from '../deploy/backup-state.mjs';
import {restoreState} from '../deploy/restore-state.mjs';

// Exercise real production SQLite persistence; seed only the final vote deadline
// offline to avoid a long match timer in this regression.
test('production terminal room survives host departure, offline backup, restore and rematch',{timeout:25000},async()=>{
 const dir=await mkdtemp(path.resolve('..','terminal-test-'));
 const source=path.join(dir,'source.sqlite'),backup=path.join(dir,'backup.json'),restored=path.join(dir,'restored.sqlite');
 const listener=net.createServer();listener.listen(0,'127.0.0.1');await once(listener,'listening');const port=listener.address().port;await new Promise(r=>listener.close(r));
 const base=`http://127.0.0.1:${port}`;let child;
 async function start(file){
  const env={...process.env,NODE_ENV:'production',HOST:'127.0.0.1',PORT:String(port),CONTAINERIZED:'false',TRUSTED_PROXY_IPS:'127.0.0.1',STATE_BACKEND:'sqlite',STATE_FILE:file};
  child=spawn(process.execPath,['server.js'],{env,stdio:['ignore','pipe','pipe']});let logs='';child.stdout.on('data',x=>logs+=x);child.stderr.on('data',x=>logs+=x);
  for(let i=0;i<80;i++){if(child.exitCode!==null)throw Error(logs);try{if((await fetch(base+'/ready',{signal:AbortSignal.timeout(300)})).ok)return;}catch{}await new Promise(r=>setTimeout(r,100));}throw Error('startup timeout '+logs);
 }
 async function stop(){if(child&&child.exitCode===null){const done=once(child,'exit');child.kill('SIGTERM');await done;}child=null;}
 async function action(action,data={},token='',status=200){const r=await fetch(base+'/api/action',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(5000)});const b=await r.json();assert.equal(r.status,status,`${action}: ${JSON.stringify(b)}`);return b;}
 try{
  await start(source);const host=await action('create',{name:'Host'});const clients=[host];
  for(let i=1;i<5;i++)clients.push(await action('join',{name:`P${i}`,code:host.code}));
  for(const c of clients)await action('ready',{ready:true},c.token);
  await action('start',{},host.token);await stop();
  const store=await openStorage({file:source,backend:'sqlite'});
  try{const snapshot=store.load(),room=snapshot.rooms[0][1];const wolf=room.players.find(([,p])=>p.role==='wolf')[0];const voter=room.players.find(([id,p])=>id!==wolf&&p.role!=='wolf')[0];room.phase='vote';room.deadline=Date.now()-1;room.actions=[[voter,wolf]];store.save(snapshot);}finally{store.close();}
  await start(source);const ended=await action('state',{},host.token);assert.equal(ended.phase,'end');assert.equal(ended.winner,'Warga');assert.equal(ended.selected,null);
  await action('leave',{},host.token);await action('state',{},host.token,401);
  const transferred=await action('state',{},clients[1].token);assert.equal(transferred.host,clients[1].id);assert.equal(transferred.players.length,4);await stop();
  assert.equal(backupState(source,'sqlite',backup).sessions,4);assert.equal((await restoreState(backup,restored,'sqlite')).sessions,4);
  await start(restored);const state=await action('state',{},clients[1].token);assert.equal(state.phase,'end');assert.equal(state.winner,'Warga');assert.equal(state.players.length,4);assert.equal(state.host,clients[1].id);
  const lobby=await action('rematch',{},clients[1].token);assert.equal(lobby.phase,'lobby');assert.ok(lobby.players.every(p=>p.alive&&!p.ready));
  const replacement=await action('join',{name:'Replacement',code:host.code});for(const c of [...clients.slice(1),replacement])await action('ready',{ready:true},c.token);
  const next=await action('start',{},clients[1].token);assert.equal(next.phase,'night');assert.notEqual(next.matchId,ended.matchId);
 }finally{await stop();await rm(dir,{recursive:true,force:true});}
});
