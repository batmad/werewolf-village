import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

test('authenticated API rate limit is isolated per session and cannot be bypassed with spoofed forwarding headers',{timeout:30000},async()=>{
  const child=spawn(process.execPath,['server.js'],{
    cwd:process.cwd(),
    env:{...process.env,HOST:'127.0.0.1',PORT:'0',STATE_BACKEND:'json',STATE_FILE:'',TRUSTED_PROXY_IPS:'',NO_COLOR:'1',FORCE_COLOR:'0'},
    stdio:['ignore','pipe','pipe']
  });
  let base;
  try{
    let output='';
    const deadline=Date.now()+7000;
    while(!/Werewolf listening \d+/.test(output)){
      if(Date.now()>deadline)throw new Error(`server startup timeout: ${output}`);
      const [chunk]=await once(child.stdout,'data');
      output+=String(chunk);
    }
    base=`http://127.0.0.1:${output.match(/Werewolf listening (\d+)/)[1]}`;
    async function post(body,token='',ip='203.0.113.10'){
      return fetch(base+'/api/action',{
        method:'POST',
        headers:{
          'Content-Type':'application/json',
          ...(token?{Authorization:`Bearer ${token}`}:{ }),
          'X-Real-IP':ip,
          'X-Forwarded-For':ip,
          Forwarded:`for=${ip};proto=https`
        },
        body:JSON.stringify(body)
      });
    }
    const first=await post({action:'create',name:'SessionOne'});
    assert.equal(first.status,200);
    const one=await first.json();
    const second=await post({action:'create',name:'SessionTwo'});
    assert.equal(second.status,200);
    const two=await second.json();

    for(let i=0;i<600;i++){
      const response=await post({action:'state'},one.token,`198.51.100.${(i%200)+1}`);
      assert.equal(response.status,200,`session request ${i+1} must remain within the configured 600-request window`);
    }
    const limited=await post({action:'state'},one.token,'192.0.2.77');
    assert.equal(limited.status,429,'the 601st request for the same session must be limited despite changing spoofed IP headers');
    assert.match((await limited.json()).error,/Terlalu banyak request/);

    const isolated=await post({action:'state'},two.token,'192.0.2.77');
    assert.equal(isolated.status,200,'a different authenticated session must have an independent request budget');
    assert.equal((await fetch(base+'/live')).status,200);
  }finally{
    if(child.exitCode===null){
      const exited=once(child,'exit');
      child.kill('SIGTERM');
      await exited;
    }
  }
});
