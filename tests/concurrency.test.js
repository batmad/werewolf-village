import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

for(const backend of ['json','sqlite']){
  test(`${backend}: concurrent final-seat joins cannot overfill a room`,{timeout:12000},async()=>{
    const dir=await mkdtemp(path.join(tmpdir(),'wolf-race-join-'));
    const file=path.join(dir,`state.${backend}`);
    let child,base;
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
        headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},
        body:JSON.stringify({action:name,...data})
      });
      return {status:response.status,body:await response.json()};
    }
    try{
      await start();
      const host=await action('create',{name:'Host'});
      assert.equal(host.status,200);
      for(let i=1;i<4;i++){
        const joined=await action('join',{name:`P${i}`,code:host.body.code});
        assert.equal(joined.status,200);
      }
      const simultaneous=await Promise.all([
        action('join',{name:'LastSeatA',code:host.body.code}),
        action('join',{name:'LastSeatB',code:host.body.code})
      ]);
      assert.equal(simultaneous.filter(x=>x.status===200).length,1,'exactly one request may claim the final seat');
      assert.equal(simultaneous.filter(x=>x.status===400).length,1,'the losing request must receive room-full validation');
      const state=await action('state',{},host.body.token);
      assert.equal(state.status,200);
      assert.equal(state.body.players.length,5,'room must never exceed configured capacity');
      assert.equal(new Set(state.body.players.map(p=>p.id)).size,5,'each player must have a unique identity');
    }finally{
      await stop();
      await rm(dir,{recursive:true,force:true});
    }
  });

  test(`${backend}: concurrent host start requests start a match exactly once`,{timeout:12000},async()=>{
    const dir=await mkdtemp(path.join(tmpdir(),'wolf-race-start-'));
    const file=path.join(dir,`state.${backend}`);
    let child,base;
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
        headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},
        body:JSON.stringify({action:name,...data})
      });
      return {status:response.status,body:await response.json()};
    }
    try{
      await start();
      const host=await action('create',{name:'Host'});
      assert.equal(host.status,200);
      const players=[host.body];
      for(let i=1;i<5;i++){
        const joined=await action('join',{name:`P${i}`,code:host.body.code});
        assert.equal(joined.status,200);
        players.push(joined.body);
      }
      for(const player of players){
        const ready=await action('ready',{ready:true},player.token);
        assert.equal(ready.status,200);
      }
      const starts=await Promise.all([
        action('start',{},host.body.token),
        action('start',{},host.body.token)
      ]);
      assert.equal(starts.filter(x=>x.status===200).length,1,'only one start request may transition lobby to night');
      assert.equal(starts.filter(x=>x.status===400).length,1,'the second start must see the updated phase');
      const state=await action('state',{},host.body.token);
      assert.equal(state.status,200);
      assert.equal(state.body.phase,'night');
      assert.ok(state.body.matchId,'match must have one committed identifier');
    }finally{
      await stop();
      await rm(dir,{recursive:true,force:true});
    }
  });
}
