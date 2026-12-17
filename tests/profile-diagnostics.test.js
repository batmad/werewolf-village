import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

test('profiling endpoint is unavailable unless explicitly enabled',async()=>{
  const child=spawn(process.execPath,['server.js'],{
    env:{...process.env,PORT:'0',STATE_FILE:'',ENABLE_RUNTIME_DIAGNOSTICS:'false'},
    stdio:['ignore','pipe','inherit']
  });
  try{
    const [line]=await once(child.stdout,'data');
    const base='http://127.0.0.1:'+String(line).match(/listening (\d+)/)[1];
    const response=await fetch(base+'/__profile?phase=start');
    assert.equal(response.status,404);
  }finally{
    if(child.exitCode===null){
      const exited=once(child,'exit');
      child.kill('SIGTERM');
      await exited;
    }
  }
});
