import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm,symlink,cp,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const project=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const publicDir=path.join(project,'public');

async function startServer(assetsDir=publicDir){
  const child=spawn(process.execPath,['server.js'],{
    cwd:project,
    env:{...process.env,NODE_ENV:'test',HOST:'127.0.0.1',PORT:'0',STATE_BACKEND:'json',STATE_FILE:'',WEREWOLF_TEST_PUBLIC_DIR:assetsDir,NO_COLOR:'1',FORCE_COLOR:'0'},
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
  const exited=once(child,'exit');
  child.kill('SIGTERM');
  await exited;
}

test('static file server refuses symlinks that resolve outside public root', {timeout:15000}, async()=>{
  const outside=await mkdtemp(path.join(tmpdir(),'werewolf-static-outside-'));
  const sandbox=await mkdtemp(path.resolve('..','werewolf-static-root-'));
  const sandboxPublic=path.join(sandbox,'public');
  const secret=path.join(outside,'private.txt');
  const linkName=`.security-test-${process.pid}-${Date.now()}.txt`;
  const linkPath=path.join(sandboxPublic,linkName);
  await cp(publicDir,sandboxPublic,{recursive:true});
  await writeFile(secret,'must-not-be-served');
  let server;
  try{
    await symlink(secret,linkPath);
    server=await startServer(sandboxPublic);
    const response=await fetch(`${server.base}/${linkName}`);
    assert.equal(response.status,404);
    assert.doesNotMatch(await response.text(),/must-not-be-served/);
    const normal=await fetch(`${server.base}/`);
    assert.equal(normal.status,200,'normal public assets remain available');
  }finally{
    if(server)await stop(server.child);
    await rm(sandbox,{recursive:true,force:true});
    await rm(outside,{recursive:true,force:true});
  }
});

test('static server still serves files inside public root', {timeout:12000}, async()=>{
  const server=await startServer();
  try{
    const response=await fetch(`${server.base}/app.js`);
    assert.equal(response.status,200);
    assert.match(response.headers.get('content-type')||'',/javascript/);
  }finally{await stop(server.child);}
});


test('static file server rejects encoded traversal attempts without exposing outside files', {timeout:15000}, async()=>{
  const outside=await mkdtemp(path.join(tmpdir(),'werewolf-traversal-outside-'));
  const secret=path.join(outside,'private.txt');
  const {writeFile}=await import('node:fs/promises');
  await writeFile(secret,'outside-public-root-secret');
  const server=await startServer();
  try{
    const attempts=[
      '/%2e%2e/private.txt',
      '/%2e%2e%2fprivate.txt',
      '/..%2fprivate.txt',
      '/%252e%252e%252fprivate.txt'
    ];
    for(const route of attempts){
      const response=await fetch(server.base+route);
      assert.notEqual(response.status,200,`unexpected success for ${route}`);
      assert.doesNotMatch(await response.text(),/outside-public-root-secret/);
    }
  }finally{
    await stop(server.child);
    await rm(outside,{recursive:true,force:true});
  }
});
