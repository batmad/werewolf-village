import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifyEndurance as verify} from '../deploy/verify-endurance.mjs';
import {readFileSync} from 'node:fs';
const version='1.0.0-rc.test';
const verifyEndurance=report=>verify(report,version);
const valid=()=>({releaseVersion:version,matchEvidence:Array.from({length:125},(_,i)=>({matchId:String(i),packets:[1,1,1,1,1]})),status:'passed',backend:'sqlite',requestedMatches:125,completedMatches:125,players:5,sameServer:true,sameSessions:true,elapsedMs:3750000,ssePackets:[125,126,127,128,129],heapSamples:Array.from({length:126},(_,i)=>({elapsedMs:i*30000,heapAfterGcMiB:10,rssMiB:50}))});
test('complete endurance evidence is accepted',()=>assert.equal(verifyEndurance(valid()).postGcHeapDriftMiB,0));
test('short or incomplete run is rejected',()=>{for(const patch of [{elapsedMs:3599999},{status:'partial'},{completedMatches:124},{sameSessions:false},{ssePackets:[1,2,3,4,5]},{heapSamples:[]}])assert.throws(()=>verifyEndurance({...valid(),...patch}));});
test('manual hosted workflow runs and verifies endurance and retains evidence',()=>{const y=readFileSync(new URL('../.github/workflows/endurance.yml',import.meta.url),'utf8');assert.match(y,/workflow_dispatch/);assert.match(y,/--matches=125/);assert.match(y,/verify-endurance\.mjs/);assert.match(y,/if: always\(\)/);});

test('elapsed duration alone cannot substitute for 60 minutes of memory observations',()=>{const report=valid();report.heapSamples=report.heapSamples.map((s,i)=>({...s,elapsedMs:i*1000}));assert.throws(()=>verifyEndurance(report),/Memory observation/);});
test('null memory sample is rejected',()=>{const report=valid();report.heapSamples[50]=null;assert.throws(()=>verifyEndurance(report),/Missing memory evidence/);});

test('endurance rejects another release version',()=>assert.throws(()=>verifyEndurance({...valid(),releaseVersion:'old'}),/Release identity/));
test('endurance requires unique match IDs and per-player packet evidence',()=>{for(const bad of [m=>m.pop(),m=>m[1].matchId=m[0].matchId,m=>m[0].packets[2]=0,m=>m[0].packets[2]=100]){const r=valid();bad(r.matchEvidence);assert.throws(()=>verifyEndurance(r),/SSE/);}});

test('endurance rejects excessive retained heap or peak RSS',()=>{for(const mutate of [s=>s.at(-1).heapAfterGcMiB=43,s=>s[60].rssMiB=385]){const r=valid();mutate(r.heapSamples);assert.throws(()=>verifyEndurance(r),/memory budget/);}});
