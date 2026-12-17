import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

const clientId='0123456789abcdef0123456789abcdef';

for(const backend of ['json','sqlite']){
  test(`${backend}: same browser session reconnects to active match after stream loss and server restart`,{timeout:12000},async()=>{
    const dir=await mkdtemp(path.join(tmpdir(),'wolf-network-reconnect-'));
    const file=path.join(dir,`state.${backend}`);
    let child,base,reader;
    async function start(){
      child=spawn(process.execPath,['server.js'],{
        env:{...process.env,HOST:'127.0.0.1',PORT:'0',STATE_BACKEND:backend,STATE_FILE:file},
        stdio:['ignore','pipe','inherit']
      });
      const [line]=await once(child.stdout,'data');
      const match=String(line).match(/listening (\d+)/);
      assert.ok(match,'server must report its ephemeral port');
      base=`http://127.0.0.1:${match[1]}`;
    }
    async function stop(){
      if(!child)return;
      const exited=once(child,'exit');
      child.kill('SIGTERM');
      await exited;
      child=null;
    }
    async function action(name,data={},token=''){
      const response=await fetch(base+'/api/action',{
        method:'POST',
        headers:{
          'Content-Type':'application/json',
          Authorization:`Bearer ${token}`,
          'X-Client-Instance':clientId
        },
        body:JSON.stringify({action:name,...data})
      });
      const body=await response.json();
      assert.equal(response.status,200,`${name}: ${JSON.stringify(body)}`);
      return body;
    }
    async function open(token){
      const response=await fetch(base+'/api/events',{
        headers:{Authorization:`Bearer ${token}`,'X-Client-Instance':clientId}
      });
      assert.equal(response.status,200);
      reader=response.body.getReader();
      const decoder=new TextDecoder();
      let buffer='';
      while(true){
        const part=await reader.read();
        assert.equal(part.done,false,'SSE stream should deliver a snapshot');
        buffer+=decoder.decode(part.value,{stream:true});
        const found=buffer.match(/data: ([^\n]+)\n\n/);
        if(found)return JSON.parse(found[1]);
      }
    }
    try{
      await start();
      const host=await action('create',{name:'Host',config:{night:120}});
      const clients=[host];
      for(let i=1;i<5;i++)clients.push(await action('join',{name:`P${i}`,code:host.code}));
      for(const player of clients)await action('ready',{ready:true},player.token);
      await action('start',{},host.token);
      const before=await open(host.token);
      assert.equal(before.phase,'night');
      assert.equal(before.role,clients[0].id===before.me?before.role:undefined);
      const matchId=before.matchId;
      await reader.cancel();
      reader=null;

      // A transient stream loss must not revoke the active browser identity.
      const afterDrop=await open(host.token);
      assert.equal(afterDrop.matchId,matchId);
      assert.equal(afterDrop.phase,'night');
      assert.equal(afterDrop.me,before.me);
      await reader.cancel();
      reader=null;

      // The active tab identity is durable; the same tab can recover after restart.
      await stop();
      await start();
      const afterRestart=await open(host.token);
      assert.equal(afterRestart.matchId,matchId);
      assert.equal(afterRestart.phase,'night');
      assert.equal(afterRestart.role,before.role);
      assert.equal(afterRestart.me,before.me);
      assert.ok(afterRestart.players.every(player=>!('role' in player)));
      const state=await action('state',{},host.token);
      assert.equal(state.matchId,matchId);
      assert.equal(state.phase,'night');
    }finally{
      if(reader)await reader.cancel().catch(()=>{});
      await stop();
      await rm(dir,{recursive:true,force:true});
    }
  });
}
