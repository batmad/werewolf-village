import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
test('SIGTERM closes live SSE and preserves session snapshot', {timeout:12000}, async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'wolf-stop-'));const file=path.join(dir,'state.json');
 const child=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0',STATE_FILE:file,STATE_BACKEND:'json'},stdio:['ignore','pipe','inherit']});
 try{
  const [c]=await once(child.stdout,'data');const url='http://127.0.0.1:'+String(c).match(/listening (\d+)/)[1];
  const h=await (await fetch(url+'/api/action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'create',name:'Host'})})).json();
  const res=await fetch(url+'/api/events',{headers:{Authorization:'Bearer '+h.token}});assert.equal(res.status,200);
  const reader=res.body.getReader();assert.equal((await reader.read()).done,false);
  const exited=once(child,'exit');child.kill('SIGTERM');
  const [code,signal]=await exited;assert.equal(code,0);assert.equal(signal,null);
  while(!(await reader.read()).done){}
  const state=JSON.parse(await readFile(file,'utf8'));assert.equal(state.sessions[0][0],h.token);
 }finally{if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');await rm(dir,{recursive:true,force:true});}
});
