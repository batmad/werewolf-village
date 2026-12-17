import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

test('repeated room create/leave releases room capacity and server stays ready',{timeout:10000},async()=>{
  const child=spawn(process.execPath,['server.js'],{
    env:{...process.env,HOST:'127.0.0.1',PORT:'0',STATE_BACKEND:'json',STATE_FILE:''},
    stdio:['ignore','pipe','inherit']
  });
  let output='';
  try{
    const port=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('server startup timeout: '+output)),5000);
      child.stdout.on('data',chunk=>{
        output+=chunk.toString().replace(/\u001b\[[0-?]*[ -/]*[@-~]/g,'');
        const match=output.match(/Werewolf listening\s+(\d+)/);
        if(match){clearTimeout(timer);resolve(Number(match[1]));}
      });
      child.once('error',error=>{clearTimeout(timer);reject(error);});
      child.once('exit',code=>{clearTimeout(timer);reject(new Error('server exited '+code));});
    });
    const base='http://127.0.0.1:'+port;
    async function post(body,token=''){
      const response=await fetch(base+'/api/action',{
        method:'POST',
        headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},
        body:JSON.stringify(body)
      });
      const payload=await response.text();
      assert.equal(response.status,200,payload);
      return payload?JSON.parse(payload):{};
    }
    for(let i=0;i<35;i++){
      const host=await post({action:'create',name:'Host'+i});
      assert.ok(host.code);
      await post({action:'leave'},host.token);
    }
    const ready=await fetch(base+'/ready');
    assert.equal(ready.status,200);
    assert.deepEqual(await ready.json(),{status:'ready'});
    const finalRoom=await post({action:'create',name:'FinalHost'});
    assert.ok(finalRoom.code);
  }finally{
    const exited=once(child,'exit');
    child.kill('SIGTERM');
    await exited;
  }
});
