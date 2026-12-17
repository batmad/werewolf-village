import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

const tabA='aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const tabB='bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';

for(const backend of ['json','sqlite']){
  test(`${backend}: explicit tab takeover replaces old stream and fences old-tab actions`,{timeout:15000},async()=>{
    const dir=await mkdtemp(path.join(tmpdir(),'wolf-tab-takeover-'));
    const file=path.join(dir,`state.${backend}`);
    let child,base,readerA,readerB;
    async function start(){
      child=spawn(process.execPath,['server.js'],{
        env:{...process.env,HOST:'127.0.0.1',PORT:'0',STATE_BACKEND:backend,STATE_FILE:file,NO_COLOR:'1',FORCE_COLOR:'0'},
        stdio:['ignore','pipe','inherit']
      });
      let output='';
      while(!/Werewolf listening \d+/.test(output)){
        const [chunk]=await once(child.stdout,'data');
        output+=String(chunk);
      }
      const match=output.match(/Werewolf listening (\d+)/);
      assert.ok(match,'server reports ephemeral port');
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
        headers:{
          'Content-Type':'application/json',
          Authorization:`Bearer ${token}`,
          ...(clientId?{'X-Client-Instance':clientId}:{})
        },
        body:JSON.stringify({action:name,...data})
      });
      return {status:response.status,body:await response.json()};
    }
    async function open(token,clientId){
      const response=await fetch(base+'/api/events',{
        headers:{Authorization:`Bearer ${token}`,'X-Client-Instance':clientId}
      });
      assert.equal(response.status,200);
      return response.body.getReader();
    }
    async function readEvent(reader){
      const decoder=new TextDecoder();
      let buffer='';
      while(true){
        const {value,done}=await reader.read();
        assert.equal(done,false,'expected SSE event before stream closes');
        buffer+=decoder.decode(value,{stream:true});
        const parts=buffer.split('\n\n');
        buffer=parts.pop();
        for(const part of parts){
          if(part.startsWith('event: replaced'))return 'replaced';
          if(part.startsWith('data: '))return JSON.parse(part.slice(6));
        }
      }
    }
    try{
      await start();;
      const created=await action('create',{name:'Host'},'');
      assert.equal(created.status,200);
      const token=created.body.token;

      readerA=await open(token,tabA);;
      const initial=await readEvent(readerA);;
      assert.equal(initial.me,created.body.id);

      const allowedA=await action('state',{},token,tabA);
      assert.equal(allowedA.status,200,'current tab can act');

      readerB=await open(token,tabB);;
      const takeoverSnapshot=await readEvent(readerB);;
      assert.equal(takeoverSnapshot.me,created.body.id);

      const replaced=await readEvent(readerA);;
      assert.equal(replaced,'replaced','previous stream is explicitly replaced');

      const fenced=await action('state',{},token,tabA);
      assert.equal(fenced.status,409,'old tab is fenced after takeover');
      assert.match(fenced.body.error,/Session sedang aktif/);

      const allowedB=await action('state',{},token,tabB);
      assert.equal(allowedB.status,200,'new active tab can continue the same session');

      // A request without tab identity must not bypass the active-tab fence.
      const missingIdentity=await action('state',{},token);
      assert.equal(missingIdentity.status,409);
    }finally{
      if(readerA)await readerA.cancel().catch(()=>{});
      if(readerB)await readerB.cancel().catch(()=>{});
      await stop();
      await rm(dir,{recursive:true,force:true});
    }
  });
}


for(const backend of ['json','sqlite']){
  test(`${backend}: simultaneous tab reconnects leave exactly one active session owner`,{timeout:15000},async()=>{
    const dir=await mkdtemp(path.join(tmpdir(),'wolf-tab-race-'));
    const file=path.join(dir,`state.${backend}`);
    let child,base;
    const readers=[];
    async function start(){
      child=spawn(process.execPath,['server.js'],{
        env:{...process.env,HOST:'127.0.0.1',PORT:'0',STATE_BACKEND:backend,STATE_FILE:file,NO_COLOR:'1',FORCE_COLOR:'0'},
        stdio:['ignore','pipe','inherit']
      });
      let output='';
      while(!/Werewolf listening \d+/.test(output)){
        const [chunk]=await once(child.stdout,'data');
        output+=String(chunk);
      }
      const match=output.match(/Werewolf listening (\d+)/);
      assert.ok(match,'server reports ephemeral port');
      base=`http://127.0.0.1:${match[1]}`;
    }
    async function stop(){
      if(!child)return;
      const exited=once(child,'exit');
      child.kill('SIGTERM');
      await exited;
      child=null;
    }
    async function action(token,clientId){
      const response=await fetch(base+'/api/action',{
        method:'POST',
        headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`,'X-Client-Instance':clientId},
        body:JSON.stringify({action:'state'})
      });
      return {status:response.status,body:await response.json()};
    }
    try{
      await start();
      const createdResponse=await fetch(base+'/api/action',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:'create',name:'RaceHost'})
      });
      assert.equal(createdResponse.status,200);
      const created=await createdResponse.json();
      const tabs=[
        'cccccccccccccccccccccccccccccccc',
        'dddddddddddddddddddddddddddddddd'
      ];
      const opened=await Promise.all(tabs.map(async id=>{
        const response=await fetch(base+'/api/events',{
          headers:{Authorization:`Bearer ${created.token}`,'X-Client-Instance':id}
        });
        assert.equal(response.status,200);
        const reader=response.body.getReader();readers.push(reader);
        return response;
      }));
      assert.equal(opened.length,2);
      const actions=await Promise.all(tabs.map(id=>action(created.token,id)));
      assert.deepEqual(actions.map(x=>x.status).sort((a,b)=>a-b),[200,409],
        'only the final tab owner may continue the session');
      const winner=tabs[actions.findIndex(x=>x.status===200)];
      const loser=tabs[actions.findIndex(x=>x.status===409)];
      assert.equal((await action(created.token,winner)).status,200);
      assert.equal((await action(created.token,loser)).status,409);
    }finally{
      await Promise.allSettled(readers.map(reader=>reader.cancel()));
      await stop();
      await rm(dir,{recursive:true,force:true});
    }
  });
}
