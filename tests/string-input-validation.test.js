import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

test('API rejects non-string names, room codes, passwords and chat payloads', async t => {
  const child = spawn(process.execPath, ['server.js'], {
    env: {...process.env, PORT:'0', STATE_FILE:''},
    stdio:['ignore','pipe','inherit']
  });
  t.after(() => child.kill());
  let output='';
  const port = await new Promise((resolve,reject) => {
    const timer=setTimeout(()=>reject(new Error(`startup timeout: ${output}`)),5000);
    child.stdout.on('data',chunk=>{
      output+=chunk.toString();
      const match=output.match(/listening\s+(\d+)/i);
      if(match){clearTimeout(timer);resolve(Number(match[1]));}
    });
    child.once('error',error=>{clearTimeout(timer);reject(error);});
    child.once('exit',code=>{clearTimeout(timer);reject(new Error(`server exited ${code}: ${output}`));});
  });
  const url=`http://127.0.0.1:${port}/api/action`;
  const post=(body,token='')=>fetch(url,{method:'POST',headers:{'content-type':'application/json',authorization:token?`Bearer ${token}`:''},body:JSON.stringify(body)});
  for (const name of [42,true,{},[]]) {
    const response=await post({action:'create',name});
    assert.equal(response.status,400,`name=${JSON.stringify(name)}`);
  }
  const created=await post({action:'create',name:'Host'});
  assert.equal(created.status,200);
  const host=await created.json();
  for (const code of [123,true,{},[]]) {
    const response=await post({action:'join',name:'Guest',code});
    assert.equal(response.status,400,`code=${JSON.stringify(code)}`);
  }
  const badPassword=await post({action:'join',name:'Guest',code:host.code,password:{}});
  assert.equal(badPassword.status,400);
  const joined=await post({action:'join',name:'Guest',code:host.code});
  assert.equal(joined.status,200);
  const guest=await joined.json();
  for (const text of [42,true,{},[]]) {
    const response=await post({action:'chat',text},guest.token);
    assert.equal(response.status,400,`text=${JSON.stringify(text)}`);
  }
  const valid=await post({action:'chat',text:'hello'},guest.token);
  assert.equal(valid.status,200);
});
