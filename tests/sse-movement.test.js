import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

test('non-durable daytime movement invalidates SSE snapshot revision', {timeout:20000}, async()=>{
  const child=spawn(process.execPath,['server.js'],{
    env:{...process.env,PORT:'0',STATE_BACKEND:'json',STATE_FILE:''},
    stdio:['ignore','pipe','inherit']
  });
  let reader;
  try{
    const [line]=await once(child.stdout,'data');
    const base='http://127.0.0.1:'+String(line).match(/listening (\d+)/)[1];
    async function action(name,data={},token=''){
      const response=await fetch(base+'/api/action',{
        method:'POST',
        headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},
        body:JSON.stringify({action:name,...data})
      });
      const body=await response.json();
      assert.equal(response.status,200,JSON.stringify(body));
      return body;
    }
    const host=await action('create',{name:'Host',config:{villager:2,wolf:1,seer:1,doctor:1,night:10,day:30,vote:10}});
    const clients=[host];
    for(let i=1;i<5;i++)clients.push(await action('join',{name:`P${i}`,code:host.code}));
    for(const client of clients)await action('ready',{ready:true},client.token);
    await action('start',{},host.token);
    const response=await fetch(base+'/api/events',{headers:{Authorization:`Bearer ${host.token}`}});
    assert.equal(response.status,200);
    reader=response.body.getReader();
    const decoder=new TextDecoder();
    async function nextData(){
      let buffer='';
      while(true){
        const chunk=await reader.read();
        assert.equal(chunk.done,false);
        buffer+=decoder.decode(chunk.value,{stream:true});
        const match=buffer.match(/data: ([^\n]+)\n\n/);
        if(match)return JSON.parse(match[1]);
      }
    }
    const initial=await nextData();
    assert.equal(initial.phase,'night');
    const day=await nextData();
    assert.equal(day.phase,'day');
    const before=day.players.find(p=>p.id===host.id);
    const moved=await action('move',{dx:1,dy:0},host.token);
    assert.ok(moved.players.find(p=>p.id===host.id).x!==before.x || moved.players.find(p=>p.id===host.id).y!==before.y);
    const pushed=await nextData();
    const after=pushed.players.find(p=>p.id===host.id);
    assert.ok(after.x!==before.x || after.y!==before.y,'SSE must publish the moved position');
  } finally {
    if(reader)await reader.cancel().catch(()=>{});
    if(child.exitCode===null){
      const exited=once(child,'exit');
      child.kill('SIGTERM');
      await exited;
    }
  }
});
