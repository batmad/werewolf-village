import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {mkdtemp,rm,stat} from 'node:fs/promises';
import path from 'node:path';

async function unusedPort(){
  const probe=createServer();
  await new Promise((resolve,reject)=>probe.once('error',reject).listen(0,'127.0.0.1',resolve));
  const {port}=probe.address();
  await new Promise((resolve,reject)=>probe.close(error=>error?reject(error):resolve()));
  return port;
}

test('production SQLite runtime starts ready and drains cleanly on SIGTERM',{timeout:20000},async()=>{
  const reports=path.join(process.cwd(),'reports');
  const directory=await mkdtemp(path.join(reports,'production-runtime-'));
  const stateFile=path.join(directory,'sessions.sqlite');
  const port=await unusedPort();
  const child=spawn(process.execPath,['server.js'],{
    cwd:process.cwd(),
    env:{
      ...process.env,
      NODE_ENV:'production',
      STATE_BACKEND:'sqlite',
      STATE_FILE:stateFile,
      HOST:'127.0.0.1',
      TRUSTED_PROXY_IPS:'127.0.0.1',
      PORT:String(port)
    },
    stdio:['ignore','pipe','pipe']
  });
  let output='',stderr='';
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data',chunk=>output+=chunk);
  child.stderr.on('data',chunk=>stderr+=chunk);
  try{
    const base=`http://127.0.0.1:${port}`;
    let live=false,lastError;
    const deadline=Date.now()+8000;
    while(Date.now()<deadline&&child.exitCode===null){
      try{
        const response=await fetch(`${base}/live`,{signal:AbortSignal.timeout(500)});
        if(response.ok){live=true;break;}
      }catch(error){lastError=error;}
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    assert.equal(child.exitCode,null,`production process exited during startup: ${output}\n${stderr}`);
    assert.equal(live,true,`production liveness did not become ready: ${lastError}\n${output}\n${stderr}`);
    for(const route of ['/ready','/health']){
      const response=await fetch(`${base}${route}`,{signal:AbortSignal.timeout(1000)});
      assert.equal(response.status,200,`${route} should return HTTP 200`);
    }
    child.kill('SIGTERM');
    const exit=await Promise.race([
      new Promise(resolve=>child.once('exit',(code,signal)=>resolve({code,signal}))),
      new Promise((_,reject)=>setTimeout(()=>reject(new Error('SIGTERM shutdown exceeded 5 seconds')),6000))
    ]);
    assert.equal(exit.signal,null,`process terminated by ${exit.signal}`);
    assert.equal(exit.code,0,`graceful shutdown failed: ${output}\n${stderr}`);
    const persisted=await stat(stateFile);
    assert.ok(persisted.size>0,'SQLite database should be present after shutdown');
  }finally{
    if(child.exitCode===null&&child.signalCode===null){
      child.kill('SIGKILL');
      await new Promise(resolve=>child.once('exit',resolve));
    }
    await rm(directory,{recursive:true,force:true});
  }
});
