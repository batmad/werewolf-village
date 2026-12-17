import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifyRecovery} from '../deploy/container-recovery-acceptance.mjs';
import {readFileSync} from 'node:fs';
const fixture=({lost=false}={})=>{let replaced=false;const state={me:'id',phase:'lobby',config:{counts:{wolf:1}}};return {recreate:async()=>{replaced=true},request:async(action,data,token)=>{if(action==='create')return {id:'id',code:'ROOM',token:'secret'};assert.equal(token,'secret');return replaced&&lost?{...state,me:'different'}:state;}}};
test('recovery gate accepts retained authenticated session',async()=>{await verifyRecovery(fixture());});
test('recovery gate rejects lost authenticated session',async()=>{await assert.rejects(verifyRecovery(fixture({lost:true})),/session identity/);});
test('both hosted Docker jobs require replacement recovery with explicit opt-in',()=>{for(const file of ['ci.yml','acceptance.yml']){const yaml=readFileSync(new URL('../.github/workflows/'+file,import.meta.url),'utf8');assert.match(yaml,/CI_CONTAINER_RECOVERY=true node deploy\/container-recovery-acceptance\.mjs/);assert.ok(yaml.indexOf('container-recovery-acceptance.mjs')<yaml.indexOf('docker compose down'));}});
