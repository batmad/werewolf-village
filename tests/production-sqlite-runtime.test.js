import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
import net from 'node:net';

test('production mode SQLite survives restart and passes live multiplayer gate',{timeout:25000},async()=>{
 const dir=await mkdtemp(path.resolve('..','runtime-test-'));
 const socket=net.createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise(r=>socket.close(r));
 const base=`http://127.0.0.1:${port}`;let child;
 const env={...process.env,NODE_ENV:'production',HOST:'127.0.0.1',PORT:String(port),CONTAINERIZED:'false',TRUSTED_PROXY_IPS:'127.0.0.1',STATE_BACKEND:'sqlite',STATE_FILE:path.join(dir,'state.sqlite')};
 async function start(){child=spawn(process.execPath,['server.js'],{env,stdio:['ignore','pipe','pipe']});let logs='';child.stdout.on('data',x=>logs+=x);child.stderr.on('data',x=>logs+=x);for(let i=0;i<80;i++){if(child.exitCode!==null)throw Error(logs);try{if((await fetch(base+'/ready',{signal:AbortSignal.timeout(300)})).ok)return;}catch{}await new Promise(r=>setTimeout(r,100));}throw Error('startup timeout '+logs);}
 async function stop(){if(child&&child.exitCode===null){const done=once(child,'exit');child.kill('SIGTERM');await done;}child=null;}
 async function action(action,data={},token=''){const res=await fetch(base+'/api/action',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(5000)});assert.equal(res.status,200);return res.json();}
 try{await start();const host=await action('create',{name:'Recovery host'});await stop();await start();const state=await action('state',{},host.token);assert.equal(state.me,host.id);assert.equal(state.phase,'lobby');const runner=spawn(process.execPath,['deploy/production-gameplay-acceptance.mjs',base],{stdio:['ignore','pipe','pipe']});let out='';runner.stdout.on('data',x=>out+=x);runner.stderr.on('data',x=>out+=x);const [code]=await once(runner,'exit');assert.equal(code,0,out);assert.match(out,/5\/5 production gameplay acceptance checks passed/);}finally{await stop();await rm(dir,{recursive:true,force:true});}
});
