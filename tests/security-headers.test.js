import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

async function startServer(){
  const child=spawn(process.execPath,['server.js'],{
    env:{...process.env,PORT:'0',STATE_BACKEND:'json',STATE_FILE:'',NO_COLOR:'1',FORCE_COLOR:'0'},
    stdio:['ignore','pipe','inherit']
  });
  const [line]=await once(child.stdout,'data');
  const match=String(line).match(/listening (\d+)/);
  assert.ok(match,'server should report its ephemeral port');
  return {child,url:`http://127.0.0.1:${match[1]}`};
}
async function stopServer(child){
  if(child.exitCode!==null)return;
  const exited=once(child,'exit');
  child.kill('SIGTERM');
  await exited;
}
function assertSecurityHeaders(response){
  assert.equal(response.headers.get('x-content-type-options'),'nosniff');
  assert.equal(response.headers.get('referrer-policy'),'no-referrer');
  assert.equal(response.headers.get('x-frame-options'),'DENY');
  assert.equal(response.headers.get('permissions-policy'),'camera=(), microphone=(), geolocation=()');
  assert.equal(response.headers.get('cross-origin-resource-policy'),'same-origin');
  const csp=response.headers.get('content-security-policy')||'';
  assert.match(csp,/default-src 'self'/);
  assert.match(csp,/frame-ancestors 'none'/);
  assert.match(csp,/base-uri 'none'/);
  assert.doesNotMatch(csp,/\*|unsafe-eval/);
}

test('security headers are present on the application shell and static assets',async()=>{
  const {child,url}=await startServer();
  try{
    const page=await fetch(url+'/');
    assert.equal(page.status,200);
    assertSecurityHeaders(page);
    const asset=await fetch(url+'/app.js');
    assert.equal(asset.status,200);
    assertSecurityHeaders(asset);
  }finally{await stopServer(child);}
});

test('API success and error responses are explicitly non-cacheable',async()=>{
  const {child,url}=await startServer();
  try{
    const unauthorized=await fetch(url+'/api/action',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action:'state'})
    });
    assert.equal(unauthorized.status,401);
    assert.equal(unauthorized.headers.get('cache-control'),'no-store');
    assertSecurityHeaders(unauthorized);
    const ready=await fetch(url+'/ready');
    assert.equal(ready.status,200);
    assert.equal(ready.headers.get('cache-control'),'no-store');
    assertSecurityHeaders(ready);
  }finally{await stopServer(child);}
});


test('SSE stream responses carry private no-store and anti-buffering headers',async()=>{
  const {child,url}=await startServer();
  let reader;
  try{
    const created=await fetch(url+'/api/action',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action:'create',name:'StreamHeaderHost'})
    });
    assert.equal(created.status,200);
    const session=await created.json();
    const response=await fetch(url+'/api/events',{
      headers:{Authorization:`Bearer ${session.token}`,'X-Client-Instance':'0123456789abcdef0123456789abcdef'}
    });
    assert.equal(response.status,200);
    assert.equal(response.headers.get('content-type'),'text/event-stream');
    assert.equal(response.headers.get('cache-control'),'no-store, no-transform');
    assert.equal(response.headers.get('x-accel-buffering'),'no');
    assertSecurityHeaders(response);
    reader=response.body.getReader();
    const first=await reader.read();
    assert.equal(first.done,false);
    assert.match(new TextDecoder().decode(first.value),/connected|data:/);
  }finally{
    if(reader)await reader.cancel().catch(()=>{});
    await stopServer(child);
  }
});
