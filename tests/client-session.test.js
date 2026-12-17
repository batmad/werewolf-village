import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

const client = n => n.toString(16).padStart(32,'0');

test('a newer tab takes over a session and stale tab actions remain rejected after restart', {timeout:9000}, async () => {
  const dir=await mkdtemp(path.join(tmpdir(),'wolf-tabs-')),file=path.join(dir,'sessions.json');
  let child,firstReader,secondReader,base;
  const start=async()=>{
    child=spawn(process.execPath,['server.js'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0',STATE_FILE:file},stdio:['ignore','pipe','inherit']});
    const [line]=await once(child.stdout,'data');base='http://127.0.0.1:'+String(line).match(/listening (\d+)/)[1];
  };
  const stop=async()=>{if(!child)return;const done=once(child,'exit');child.kill('SIGTERM');await done;child=null;};
  const call=async(action,data={},token='',id)=>fetch(base+'/api/action',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token,...(id?{'X-Client-Instance':id}:{})},body:JSON.stringify({action,...data})});
  try {
    await start();
    const created=await call('create',{name:'Host'});assert.equal(created.status,200);const host=await created.json();
    const open=async id=>fetch(base+'/api/events',{headers:{Authorization:'Bearer '+host.token,'X-Client-Instance':id}});
    const readUntil=async(reader,pattern)=>{let text='';while(!pattern.test(text)){const part=await reader.read();assert.ok(!part.done);text+=new TextDecoder().decode(part.value);}return text;};
    const first=await open(client(1));assert.equal(first.status,200);firstReader=first.body.getReader();await readUntil(firstReader,/data: /);
    const second=await open(client(2));assert.equal(second.status,200);secondReader=second.body.getReader();await readUntil(secondReader,/data: /);
    await readUntil(firstReader,/event: replaced/);
    assert.equal((await call('ready',{ready:true},host.token,client(1))).status,409);
    assert.equal((await call('ready',{ready:true},host.token,client(2))).status,200);
    assert.equal((await call('state',{},host.token)).status,409);
    await firstReader.cancel();firstReader=null;await secondReader.cancel();secondReader=null;
    await stop();await start();
    assert.equal((await call('state',{},host.token,client(1))).status,409);
    assert.equal((await call('state',{},host.token,client(2))).status,200);
  } finally {
    await firstReader?.cancel().catch(()=>{});await secondReader?.cancel().catch(()=>{});
    await stop();await rm(dir,{recursive:true,force:true});
  }
});
