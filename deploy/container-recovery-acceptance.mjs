#!/usr/bin/env node
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {pathToFileURL} from 'node:url';

// Dedicated, disposable CI stack only. Never run against a live production room.
export async function verifyRecovery({request,recreate}) {
  const host=await request('create',{name:'CI recovery host'});
  assert.ok(host.token && host.id && host.code,'room creation must return session identity');
  const before=await request('state',{},host.token);
  assert.equal(before.me,host.id);
  assert.equal(before.phase,'lobby');
  await recreate();
  const after=await request('state',{},host.token);
  assert.equal(after.me,before.me,'session identity must survive container replacement');
  assert.equal(after.phase,before.phase);
  assert.deepEqual(after.config,before.config);
  console.log('PASS authenticated lobby survives container replacement');
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  assert.equal(process.env.CI_CONTAINER_RECOVERY,'true','explicit disposable CI stack opt-in required');
  const base='http://127.0.0.1:3000';
  const request=async(action,data={},token='')=>{
    const r=await fetch(base+'/api/action',{method:'POST',headers:{'Content-Type':'application/json','Connection':'close',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(7000)});
    assert.equal(r.status,200,`${action} returned HTTP ${r.status}`);
    return r.json();
  };
  // Keep the event loop responsive while Docker replaces the HTTP endpoint.
  // Recovery requests use fresh connections and retain all state assertions.
  const recreate=async()=>{
    const {stdout,stderr}=await promisify(execFile)('docker',['compose','up','-d','--force-recreate','--wait','--wait-timeout','120','werewolf'],{timeout:150000});
    if(stdout)process.stdout.write(stdout);
    if(stderr)process.stderr.write(stderr);
  };
  await verifyRecovery({request,recreate});
}
