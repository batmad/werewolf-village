import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

test('production gameplay acceptance passes against a live application',async t=>{
 const child=spawn(process.execPath,['server.js'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0',STATE_BACKEND:'json',STATE_FILE:''},stdio:['ignore','pipe','inherit']});
 t.after(()=>{if(child.exitCode===null)child.kill();});
 let output='';
 const port=await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('startup timeout '+output)),5000);
  child.stdout.on('data',chunk=>{output+=chunk.toString();const m=output.match(/listening\s+(\d+)/i);if(m){clearTimeout(timer);resolve(Number(m[1]));}});
  child.once('error',error=>{clearTimeout(timer);reject(error);});
  child.once('exit',code=>{clearTimeout(timer);reject(new Error(`server exited ${code}: ${output}`));});
 });
 for (const size of [5,15]) {
  const result=spawn(process.execPath,['deploy/production-gameplay-acceptance.mjs',`http://127.0.0.1:${port}`,String(size)],{cwd:process.cwd(),stdio:['ignore','pipe','inherit']});
  let stdout='';result.stdout.on('data',chunk=>stdout+=chunk.toString());
  const [code]=await once(result,'exit');
  assert.equal(code,0,stdout);
  assert.match(stdout,new RegExp(`${size} authenticated clients create and join one room`));
  assert.match(stdout,/5\/5 production gameplay acceptance checks passed/);
 }

});
