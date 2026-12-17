import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {writeSoakCheckpoint,writeSoakFinal} from '../deploy/soak-checkpoint.js';
test('partial soak evidence is immutable and separate from final report',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'wv-checkpoint-'));
 try{const file=path.join(dir,'final.json');const report={status:'partial',completedMatches:1,requestedMatches:2};const first=await writeSoakCheckpoint(file,report);assert.deepEqual(JSON.parse(await readFile(first,'utf8')),report);await assert.rejects(writeSoakCheckpoint(file,report),{code:'EEXIST'});await writeSoakCheckpoint(file,{...report,completedMatches:2});assert.deepEqual((await readdir(dir)).sort(),['final.json.match-001.json','final.json.match-002.json']);}finally{await rm(dir,{recursive:true,force:true});}
});
test('checkpoint rejects invalid counts and passed status',async()=>{for(const report of [{status:'passed',completedMatches:1,requestedMatches:2},{status:'partial',completedMatches:3,requestedMatches:2},{status:'partial',completedMatches:0,requestedMatches:2}])await assert.rejects(writeSoakCheckpoint('unused',report),/Invalid/);});

test('final soak report is complete and immutable',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'wv-final-'));
 try{const file=path.join(dir,'final.json');const report={status:'passed',completedMatches:2,requestedMatches:2};await assert.rejects(writeSoakFinal(file,{...report,completedMatches:1}),/Invalid/);await assert.rejects(writeSoakFinal(file,{...report,status:'partial'}),/Invalid/);await writeSoakFinal(file,report);assert.deepEqual(JSON.parse(await readFile(file,'utf8')),report);await assert.rejects(writeSoakFinal(file,report),{code:'EEXIST'});assert.deepEqual(await readdir(dir),['final.json']);}finally{await rm(dir,{recursive:true,force:true});}
});
