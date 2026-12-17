import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';

async function startServer(){
  const child=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0',STATE_FILE:''},stdio:['ignore','pipe','inherit']});
  let output='';
  const port=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error(`startup timeout: ${output}`)),5000);
    child.stdout.on('data',chunk=>{output+=chunk.toString();const match=output.match(/listening\s+(\d+)/i);if(match){clearTimeout(timer);resolve(Number(match[1]));}});
    child.once('error',error=>{clearTimeout(timer);reject(error);});
    child.once('exit',code=>{if(!/listening\s+\d+/i.test(output)){clearTimeout(timer);reject(new Error(`server exited ${code}: ${output}`));}});
  });
  return {child,url:`http://127.0.0.1:${port}`};
}

test('ready action accepts booleans only and preserves explicit false',async t=>{
  const server=await startServer();t.after(()=>server.child.kill());
  const create=await fetch(`${server.url}/api/action`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'create',name:'ReadyTypeTester'})});
  assert.equal(create.status,200);const player=await create.json();
  async function ready(value){return fetch(`${server.url}/api/action`,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${player.token}`},body:JSON.stringify({action:'ready',ready:value})});}
  for(const value of ['false','true',0,1,null,{},[]])assert.equal((await ready(value)).status,400,JSON.stringify(value));
  const falseResponse=await ready(false);assert.equal(falseResponse.status,200);assert.equal((await falseResponse.json()).players[0].ready,false);
  const trueResponse=await ready(true);assert.equal(trueResponse.status,200);assert.equal((await trueResponse.json()).players[0].ready,true);
});

test('skin action accepts safe integer numbers only',async t=>{
  const server=await startServer();t.after(()=>server.child.kill());
  const create=await fetch(`${server.url}/api/action`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'create',name:'SkinTypeTester'})});
  assert.equal(create.status,200);const player=await create.json();
  async function skin(value){return fetch(`${server.url}/api/action`,{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${player.token}`},body:JSON.stringify({action:'skin',skin:value})});}
  for(const value of ['2',true,false,null,2.5,-1,8])assert.equal((await skin(value)).status,400,JSON.stringify(value));
  for(const value of [0,2,7])assert.equal((await skin(value)).status,200,JSON.stringify(value));
});
