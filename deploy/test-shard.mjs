#!/usr/bin/env node
import {spawn} from 'node:child_process';
import {readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const testDir=path.join(root,'tests');
const shardIndex=Number.parseInt(process.env.TEST_SHARD_INDEX||'1',10);
const shardCount=Number.parseInt(process.env.TEST_SHARD_COUNT||'1',10);
const concurrency=Number.parseInt(process.env.TEST_CONCURRENCY||'2',10);
const timeout=Number.parseInt(process.env.TEST_CASE_TIMEOUT_MS||'90000',10);

for(const [name,value,min,max] of [
  ['TEST_SHARD_INDEX',shardIndex,1,256],
  ['TEST_SHARD_COUNT',shardCount,1,256],
  ['TEST_CONCURRENCY',concurrency,1,8],
  ['TEST_CASE_TIMEOUT_MS',timeout,1000,120000]
]){
  if(!Number.isSafeInteger(value)||value<min||value>max)throw new RangeError(`${name} must be an integer from ${min} to ${max}`);
}
if(shardIndex>shardCount)throw new RangeError('TEST_SHARD_INDEX cannot exceed TEST_SHARD_COUNT');

const all=(await readdir(testDir)).filter(name=>name.endsWith('.test.js')).sort();
const selected=all.filter((_,index)=>index%shardCount===shardIndex-1);
if(!selected.length)throw new Error(`Shard ${shardIndex}/${shardCount} has no test files`);
console.log(`Running shard ${shardIndex}/${shardCount}: ${selected.length}/${all.length} test files`);
const args=['--test',`--test-concurrency=${concurrency}`,`--test-timeout=${timeout}`,...selected.map(name=>path.join('tests',name))];
const child=spawn(process.execPath,args,{cwd:root,env:process.env,stdio:'inherit'});
child.once('error',error=>{console.error(error);process.exitCode=1;});
child.once('close',(code,signal)=>{
  if(signal){console.error(`Test shard terminated by ${signal}`);process.exitCode=1;}
  else process.exitCode=code??1;
});
