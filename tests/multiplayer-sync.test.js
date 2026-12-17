import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

for(const backend of ['json','sqlite']){
  test(`${backend}: all connected players receive the same phase and village chat updates`,{timeout:30000},async()=>{
    const dir=await mkdtemp(path.join(tmpdir(),'wolf-multiplayer-sync-'));
    const file=path.join(dir,`state.${backend}`);
    let child,base;
    const readers=[];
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
    async function action(name,data={},token='',clientId){
      const response=await fetch(base+'/api/action',{
        method:'POST',
        headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`,...(clientId?{'X-Client-Instance':clientId}:{})},
        body:JSON.stringify({action:name,...data})
      });
      const body=await response.json();
      assert.equal(response.status,200,`${name}: ${JSON.stringify(body)}`);
      return body;
    }
    async function openStream(client,index){
      const clientId=(index+1).toString(16).padStart(32,'0');
      const response=await fetch(base+'/api/events',{
        headers:{Authorization:`Bearer ${client.token}`,'X-Client-Instance':clientId}
      });
      assert.equal(response.status,200);
      const reader=response.body.getReader();
      readers.push(reader);
      const decoder=new TextDecoder();
      let buffer='';
      return {
        async nextData(){
          while(true){
            const match=buffer.match(/data: ([^\n]+)\n\n/);
            if(match){
              buffer=buffer.slice(match.index+match[0].length);
              return JSON.parse(match[1]);
            }
            const part=await reader.read();
            assert.equal(part.done,false,'SSE stream unexpectedly closed');
            buffer+=decoder.decode(part.value,{stream:true});
          }
        }
      };
    }
    try{
      await start();
      const host=await action('create',{name:'Host',config:{villager:2,wolf:1,seer:1,doctor:1,night:10,day:30,vote:10}});
      const clients=[host];
      for(let i=1;i<5;i++)clients.push(await action('join',{name:`P${i}`,code:host.code}));
      for(const player of clients)await action('ready',{ready:true},player.token);
      await action('start',{},host.token);

      const streams=await Promise.all(clients.map(openStream));
      const initial=await Promise.all(streams.map(stream=>stream.nextData()));
      const matchId=initial[0].matchId;
      assert.ok(matchId);
      assert.ok(initial.every(snapshot=>snapshot.phase==='night'));
      assert.ok(initial.every(snapshot=>snapshot.matchId===matchId));
      assert.ok(initial.every(snapshot=>snapshot.players.length===clients.length));

      const daytime=await Promise.all(streams.map(stream=>stream.nextData()));
      assert.ok(daytime.every(snapshot=>snapshot.phase==='day'));
      assert.ok(daytime.every(snapshot=>snapshot.matchId===matchId));

      const message='Village sync verification';
      await action('chat',{text:message},host.token,'1'.padStart(32,'0'));
      const updates=await Promise.all(streams.map(stream=>stream.nextData()));
      for(const snapshot of updates){
        assert.equal(snapshot.matchId,matchId);
        assert.equal(snapshot.phase,'day');
        assert.ok(snapshot.messages.some(item=>item.text===message),'every player must receive the village chat update');
      }
    }finally{
      await Promise.allSettled(readers.map(reader=>reader.cancel()));
      await stop();
      await rm(dir,{recursive:true,force:true});
    }
  });
}
