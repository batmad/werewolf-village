#!/usr/bin/env node
import {spawn} from 'node:child_process';
import {parseRegressionEvidence} from './regression-evidence.js';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {version}=JSON.parse(await (await import('node:fs/promises')).readFile(path.join(root,'package.json'),'utf8'));
await mkdir(path.join(root,'reports'),{recursive:true});
const reportDir=await (await import('node:fs/promises')).mkdtemp(path.join(root,'reports',`${version}-`));
const shardCount=Number.parseInt(process.env.TEST_SHARD_COUNT||'6',10);
const concurrency=Number.parseInt(process.env.TEST_CONCURRENCY||'2',10);
const timeoutMs=Number.parseInt(process.env.TEST_SHARD_TIMEOUT_MS||'180000',10);
const caseTimeout=Number.parseInt(process.env.TEST_CASE_TIMEOUT_MS||'90000',10);
for(const [name,value,min,max] of [
  ['TEST_SHARD_COUNT',shardCount,1,32],
  ['TEST_CONCURRENCY',concurrency,1,8],
  ['TEST_SHARD_TIMEOUT_MS',timeoutMs,5000,300000],
  ['TEST_CASE_TIMEOUT_MS',caseTimeout,1000,120000]
]){
  if(!Number.isSafeInteger(value)||value<min||value>max)throw new RangeError(`${name} must be an integer from ${min} to ${max}`);
}
await mkdir(reportDir,{recursive:true});
const results=[];
let anyFailed=false;
const started=Date.now();
for(let index=1;index<=shardCount;index++){
  const env={...process.env,TEST_SHARD_INDEX:String(index),TEST_SHARD_COUNT:String(shardCount),TEST_CONCURRENCY:String(concurrency),TEST_CASE_TIMEOUT_MS:String(caseTimeout)};
  delete env.NODE_TEST_CONTEXT;
  const output=await new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,['deploy/test-shard.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe'],detached:process.platform!=='win32'});
    let text='';
    const timer=setTimeout(()=>{try{if(process.platform==='win32')child.kill('SIGKILL');else process.kill(-child.pid,'SIGKILL');}catch(error){if(error.code!=='ESRCH')console.error(error);}},timeoutMs);
    child.stdout.on('data',chunk=>text+=chunk);
    child.stderr.on('data',chunk=>text+=chunk);
    child.once('error',error=>{clearTimeout(timer);reject(error);});
    child.once('close',(code,signal)=>{clearTimeout(timer);resolve({code,signal,text});});
  });
  const report=path.join(reportDir,`latest-regression-shard-${String(index).padStart(2,'0')}.txt`);
  await writeFile(report,output.text);
  const result={shard:index,code:output.code,signal:output.signal,...parseRegressionEvidence(output.text,output.code,output.signal),report:path.relative(root,report)};
  results.push(result);
  console.log(`Shard ${index}/${shardCount}: ${result.passed}/${result.tests} passed; failed=${result.failed}; skipped=${result.skipped}`);
  if(!result.ok){
    anyFailed=true;
    console.error(`Regression failed in shard ${index}. See ${result.report}`);
  }
}
const sum=key=>results.reduce((n,r)=>n+(Number.isFinite(r[key])?r[key]:0),0);
const total=sum('passed');
const summary={runtime:process.version,shardCount,passed:total,failed:sum('failed'),cancelled:sum('cancelled'),skipped:sum('skipped'),results,elapsedMs:Date.now()-started,status:anyFailed?'failed':'passed'};
await writeFile(path.join(reportDir,'latest-regression-summary.json'),JSON.stringify(summary,null,2)+'\n');
console.log(`FULL REGRESSION ${anyFailed?'FAIL':'PASS'}: ${total}/${sum('tests')} reported tests passed across ${shardCount} isolated shards in ${(summary.elapsedMs/1000).toFixed(1)}s`);
console.log('Evidence: '+path.relative(root,path.join(reportDir,'latest-regression-summary.json')));
process.exitCode=anyFailed?1:0;
