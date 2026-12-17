import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';

async function startServer(){
  const child=spawn(process.execPath,['server.js'],{
    env:{...process.env,HOST:'127.0.0.1',PORT:'0',STATE_BACKEND:'json',STATE_FILE:'',NO_COLOR:'1',FORCE_COLOR:'0'},
    stdio:['ignore','pipe','pipe']
  });
  let output='';
  const base=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error(`startup timeout: ${output}`)),7000);
    child.stdout.on('data',chunk=>{
      output+=chunk.toString();
      const match=output.match(/Werewolf listening (\d+)/);
      if(match){clearTimeout(timer);resolve(`http://127.0.0.1:${match[1]}`);}
    });
    child.stderr.on('data',chunk=>{output+=chunk.toString();});
    child.once('exit',code=>{clearTimeout(timer);reject(new Error(`server exited ${code}: ${output}`));});
  });
  return {child,base};
}
async function stop(child){
  if(child.exitCode!==null)return;
  await new Promise(resolve=>{child.once('exit',resolve);child.kill('SIGTERM');});
}

test('known API endpoints reject unsupported methods with an Allow header', {timeout:12000}, async()=>{
  const server=await startServer();
  try{
    const action=await fetch(server.base+'/api/action',{method:'GET'});
    assert.equal(action.status,405);
    assert.equal(action.headers.get('allow'),'POST');
    assert.equal(action.headers.get('cache-control'),'no-store');

    const events=await fetch(server.base+'/api/events',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
    assert.equal(events.status,405);
    assert.equal(events.headers.get('allow'),'GET');
    assert.equal(events.headers.get('cache-control'),'no-store');
  }finally{await stop(server.child);}
});

test('unknown API namespace paths never fall through to static file serving', {timeout:12000}, async()=>{
  const server=await startServer();
  try{
    const response=await fetch(server.base+'/api/nonexistent');
    assert.equal(response.status,404);
    assert.equal(response.headers.get('cache-control'),'no-store');
    assert.match(response.headers.get('content-type')||'',/application\/json/);
  }finally{await stop(server.child);}
});

test('invalid UTF-8 JSON is rejected without creating a room; valid Unicode remains supported', {timeout:12000}, async()=>{
  const server=await startServer();
  try{
    const headers={'Content-Type':'application/json'};
    const malformed=Buffer.concat([Buffer.from('{"action":"create","name":"'),Buffer.from([0xc3,0x28]),Buffer.from('"}')]);
    const rejected=await fetch(server.base+'/api/action',{method:'POST',headers,body:malformed});
    assert.equal(rejected.status,400);
    assert.match((await rejected.json()).error,/UTF-8/);
    const accepted=await fetch(server.base+'/api/action',{method:'POST',headers,body:JSON.stringify({action:'create',name:'É玩家'})});
    assert.equal(accepted.status,200);
    assert.equal((await fetch(server.base+'/live')).status,200);
  }finally{await stop(server.child);}
});
