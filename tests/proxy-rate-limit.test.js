import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

async function withServer(env,run){
  const child=spawn(process.execPath,['server.js'],{
    env:{...process.env,HOST:'127.0.0.1',PORT:'0',STATE_BACKEND:'json',STATE_FILE:'',...env},
    stdio:['ignore','pipe','pipe']
  });
  let output='';
  try{
    const base=await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(new Error(`startup timeout: ${output}`)),8000);
      const consume=chunk=>{
        output+=chunk.toString();
        const match=output.match(/Werewolf listening (\d+)/);
        if(match){clearTimeout(timeout);resolve(`http://127.0.0.1:${match[1]}`);}
      };
      child.stdout.on('data',consume);
      child.stderr.on('data',chunk=>{output+=chunk.toString();});
      child.once('exit',code=>{clearTimeout(timeout);reject(new Error(`server exited ${code}: ${output}`));});
    });
    await run(base);
  }finally{
    if(child.exitCode===null){
      const exited=once(child,'exit');
      child.kill('SIGTERM');
      await exited;
    }
  }
}

test('spoofed X-Real-IP, X-Forwarded-For and Forwarded cannot evade room creation rate limit from an untrusted peer', {timeout:30000}, async()=>{
  await withServer({TRUSTED_PROXY_IPS:''},async base=>{
    for(let i=0;i<40;i++){
      const response=await fetch(base+'/api/action',{
        method:'POST',
        headers:{'Content-Type':'application/json','X-Real-IP':`203.0.113.${(i%200)+1}`,'X-Forwarded-For':`198.51.100.${(i%200)+1}`,'Forwarded':`for=192.0.2.${(i%200)+1};proto=https`},
        body:JSON.stringify({action:'create',name:`Host${i}`})
      });
      assert.equal(response.status,200,`request ${i+1} should be allowed`);
    }
    const blocked=await fetch(base+'/api/action',{
      method:'POST',
      headers:{'Content-Type':'application/json','X-Real-IP':'198.51.100.77','X-Forwarded-For':'192.0.2.99','Forwarded':'for=203.0.113.99;proto=https'},
      body:JSON.stringify({action:'create',name:'Host41'})
    });
    assert.equal(blocked.status,429);
    assert.equal((await fetch(base+'/live')).status,200);
  });
});

test('untrusted forwarding header is not reflected in security response headers', {timeout:10000}, async()=>{
  await withServer({TRUSTED_PROXY_IPS:''},async base=>{
    const response=await fetch(base+'/',{headers:{'X-Real-IP':'203.0.113.200','Origin':'https://attacker.invalid'}});
    assert.equal(response.status,200);
    assert.equal(response.headers.get('access-control-allow-origin'),null);
    assert.equal(response.headers.get('x-frame-options'),'DENY');
    assert.ok(response.headers.get('content-security-policy'));
  });
});
