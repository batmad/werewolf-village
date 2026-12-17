import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {test} from 'node:test';
import assert from 'node:assert/strict';

async function startServer(backend,stateFile){
  const child=spawn(process.execPath,['server.js'],{
    env:{...process.env,PORT:'0',HOST:'127.0.0.1',STATE_BACKEND:backend,STATE_FILE:stateFile},
    stdio:['ignore','pipe','pipe']
  });
  let output='';
  const base=await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(new Error(`startup timeout: ${output}`)),10000);
    child.stdout.on('data',chunk=>{
      output+=chunk.toString();
      const match=output.match(/Werewolf listening (\d+)/);
      if(match){clearTimeout(timeout);resolve(`http://127.0.0.1:${match[1]}`);}
    });
    child.stderr.on('data',chunk=>{output+=chunk.toString();});
    child.once('exit',code=>{clearTimeout(timeout);reject(new Error(`server exited ${code}: ${output}`));});
  });
  return {child,base};
}
async function hardStop(child){
  if(child.exitCode!==null)return;
  const exited=once(child,'exit');
  child.kill('SIGKILL');
  await exited;
}
async function action(base,name,data={},token=''){
  const response=await fetch(`${base}/api/action`,{
    method:'POST',
    headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},
    body:JSON.stringify({action:name,...data})
  });
  const body=await response.json();
  assert.equal(response.status,200,`${name}: ${JSON.stringify(body)}`);
  return body;
}

for(const backend of ['json','sqlite']){
  test(`active match and authenticated sessions survive abrupt process kill — ${backend}`,{timeout:30000},async()=>{
    const dir=await mkdtemp(path.join(tmpdir(),'werewolf-crash-'));
    const stateFile=path.join(dir,backend==='sqlite'?'sessions.sqlite':'sessions.json');
    let first,second;
    try{
      first=await startServer(backend,stateFile);
      const host=await action(first.base,'create',{
        name:'CrashHost',
        config:{villager:2,wolf:1,seer:1,doctor:1,night:300,day:300,vote:60}
      });
      const clients=[host];
      for(let i=1;i<5;i++){
        clients.push(await action(first.base,'join',{name:`CrashPlayer${i}`,code:host.code}));
      }
      for(const client of clients)await action(first.base,'ready',{ready:true},client.token);
      const started=await action(first.base,'start',{},host.token);
      assert.equal(started.phase,'night');
      assert.ok(started.matchId);
      assert.ok(started.role);

      await hardStop(first.child);
      first=null;

      second=await startServer(backend,stateFile);
      const restored=await action(second.base,'state',{},host.token);
      assert.equal(restored.code,host.code);
      assert.equal(restored.phase,'night');
      assert.equal(restored.matchId,started.matchId);
      assert.equal(restored.players.length,5);
      assert.equal(restored.role,started.role);
      assert.equal(restored.players.filter(p=>p.ready).length,5);

      const guestState=await action(second.base,'state',{},clients[1].token);
      assert.equal(guestState.code,host.code);
      assert.equal(guestState.phase,'night');
      assert.ok(guestState.role);
      assert.notEqual(guestState.role,undefined);
      assert.ok(guestState.players.every(p=>!Object.hasOwn(p,'role')),
        'a living player snapshot must not reveal other roles');
    }finally{
      if(first?.child)await hardStop(first.child).catch(()=>{});
      if(second?.child)await hardStop(second.child).catch(()=>{});
      await rm(dir,{recursive:true,force:true});
    }
  });
}
