import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {openStorage} from '../storage.js';
for(const backend of ['json','sqlite'])test(`${backend} snapshot survives close and reopen`,async()=>{
 const dir=mkdtempSync(path.join(tmpdir(),'wolf-storage-'));let store;
 try{const file=path.join(dir,'state');store=await openStorage({file,backend});assert.equal(store.load(),null);store.save({version:1,rooms:[['ABC',{round:1}]],sessions:[]});store.save({version:1,rooms:[['ABC',{round:2}]],sessions:[]});store.close();store=null;store=await openStorage({file,backend});assert.equal(store.load().rooms[0][1].round,2);}finally{store?.close();rmSync(dir,{recursive:true,force:true});}
});

test('new SQLite file is private on POSIX even under permissive umask',{skip:process.platform==='win32'},async()=>{
 const {statSync}=await import('node:fs');const dir=mkdtempSync(path.join(tmpdir(),'wolf-private-'));let store;const old=process.umask(0);
 try{const file=path.join(dir,'state.sqlite');store=await openStorage({file,backend:'sqlite'});store.save({version:1,rooms:[],sessions:[]});assert.equal(statSync(file).mode&0o777,0o600);for(const suffix of ['-wal','-shm'])assert.equal(statSync(file+suffix).mode&0o077,0);}
 finally{process.umask(old);store?.close();rmSync(dir,{recursive:true,force:true});}
});


test('JSON snapshot ignores a stale predictable temp symlink and keeps the final file private', {skip:process.platform==='win32'}, async()=>{
 const {symlinkSync,writeFileSync,readFileSync,statSync,readdirSync}=await import('node:fs');
 const dir=mkdtempSync(path.join(tmpdir(),'wolf-json-atomic-'));const file=path.join(dir,'sessions.json');const victim=path.join(dir,'victim.txt');let store;
 try{
  writeFileSync(victim,'do not overwrite',{mode:0o600});
  symlinkSync(victim,file+'.tmp');
  store=await openStorage({file,backend:'json'});
  store.save({version:1,rooms:[],sessions:[['token',{room:'ABC'}]]});
  assert.equal(readFileSync(victim,'utf8'),'do not overwrite');
  assert.deepEqual(store.load(),{version:1,rooms:[],sessions:[['token',{room:'ABC'}]]});
  assert.equal(statSync(file).mode&0o777,0o600);
  assert.ok(readdirSync(dir).includes('sessions.json.tmp'),'legacy symlink should remain untouched');
  assert.equal(readdirSync(dir).filter(name=>name.startsWith('sessions.json.')&&name.endsWith('.tmp')&&name!=='sessions.json.tmp').length,0,'unique temporary file should be renamed away');
 }finally{store?.close();rmSync(dir,{recursive:true,force:true});}
});
