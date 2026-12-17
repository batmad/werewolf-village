import {test} from 'node:test';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import {once} from 'node:events';
test('HTTP security, invalid credentials, malformed body and duplicate streams',async()=>{let p=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0',STATE_FILE:''},stdio:['ignore','pipe','inherit']});try{let [c]=await once(p.stdout,'data');let url='http://127.0.0.1:'+String(c).match(/listening (\d+)/)[1];let post=(body,auth='',type='application/json')=>fetch(url+'/api/action',{method:'POST',headers:{Authorization:auth,'Content-Type':type},body});assert.equal((await post('{}','','text/plain')).status,415);assert.equal((await post('{')).status,400);assert.equal((await post('{"action":"state"}','Bearer fake')).status,401);let h=await (await post('{"action":"create","name":"Host"}')).json();assert.equal((await post('{"action":"state"}',h.token)).status,401);let headers={Authorization:'Bearer '+h.token};let a=await fetch(url+'/api/events',{headers});let reader=a.body.getReader();await reader.read();let b=await fetch(url+'/api/events',{headers});let done=false,received='';for(let i=0;i<20;i++){let packet=await reader.read();if(packet.done){done=true;break}received+=new TextDecoder().decode(packet.value);}assert.ok(done);assert.match(received,/event: replaced\ndata: \{\}/);await b.body.cancel();let page=await fetch(url);assert.equal(page.headers.get('x-frame-options'),'DENY');assert.ok(page.headers.get('content-security-policy'));await page.text();}finally{p.kill();}});


test('SSE reconnect churn is rate limited per authenticated session',async()=>{
  let p=spawn(process.execPath,['server.js'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0',STATE_BACKEND:'json',STATE_FILE:''},stdio:['ignore','pipe','inherit']});
  try{
    let output='';
    let port=await new Promise((resolve,reject)=>{let timer=setTimeout(()=>reject(new Error('startup timeout '+output)),5000);p.stdout.on('data',chunk=>{output+=chunk.toString();let m=output.match(/Werewolf listening\s+(\d+)/);if(m){clearTimeout(timer);resolve(Number(m[1]));}});p.once('exit',code=>reject(new Error('server exited '+code+' '+output)));});
    let url='http://127.0.0.1:'+port;
    let create=await fetch(url+'/api/action',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'create',name:'Rate test'})});
    let {token}=await create.json();
    let limited=false;
    for(let i=0;i<31;i++){
      let response=await fetch(url+'/api/events',{headers:{authorization:'Bearer '+token}});
      if(i<30){assert.equal(response.status,200);await response.body.cancel();}
      else {assert.equal(response.status,429);limited=true;}
    }
    assert.equal(limited,true);
    let health=await fetch(url+'/live');assert.equal(health.status,200);
  }finally{let exited=once(p,'exit');p.kill('SIGTERM');await exited;}
});
