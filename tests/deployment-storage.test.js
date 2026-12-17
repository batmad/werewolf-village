import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,existsSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
test('SQLite startup refuses unmigrated legacy data',()=>{
 const dir=mkdtempSync(path.join(tmpdir(),'wolf-upgrade-'));
 try{const legacy=path.join(dir,'sessions.json'),dest=path.join(dir,'sessions.sqlite');const source=JSON.stringify({version:1,rooms:[],sessions:[]});writeFileSync(legacy,source);const result=spawnSync(process.execPath,['server.js'],{env:{...process.env,PORT:'0',STATE_BACKEND:'sqlite',STATE_FILE:dest},encoding:'utf8',timeout:5000});assert.equal(result.status,1);assert.match(result.stderr,/Legacy sessions.json detected/);assert.equal(existsSync(dest),false);assert.equal(readFileSync(legacy,'utf8'),source);}finally{rmSync(dir,{recursive:true,force:true});}
});
test('deployment templates select SQLite and include migration utility',()=>{
 const docker=readFileSync('Dockerfile','utf8'),service=readFileSync('deploy/werewolf.service','utf8');assert.match(docker,/STATE_BACKEND=sqlite STATE_FILE=\/app\/data\/sessions.sqlite/);assert.match(docker,/COPY .*deploy\/migrate-state.mjs/);assert.match(service,/Environment=STATE_BACKEND=sqlite/);assert.match(service,/Environment=STATE_FILE=\/var\/lib\/werewolf\/sessions.sqlite/);
});

test('SQLite startup refuses an existing empty database beside legacy data',async()=>{
 const {openStorage}=await import('../storage.js');
 const dir=mkdtempSync(path.join(tmpdir(),'wolf-empty-upgrade-'));
 try{const legacy=path.join(dir,'sessions.json'),dest=path.join(dir,'sessions.sqlite');const source=JSON.stringify({version:1,rooms:[],sessions:[]});writeFileSync(legacy,source);const store=await openStorage({file:dest,backend:'sqlite'});store.close();const result=spawnSync(process.execPath,['server.js'],{env:{...process.env,PORT:'0',STATE_BACKEND:'sqlite',STATE_FILE:dest},encoding:'utf8',timeout:5000});assert.equal(result.status,1);assert.match(result.stderr,/SQLite contains no snapshot/);assert.equal(readFileSync(legacy,'utf8'),source);const reopened=await openStorage({file:dest,backend:'sqlite'});try{assert.equal(reopened.load(),null);}finally{reopened.close();}}
 finally{rmSync(dir,{recursive:true,force:true});}
});
