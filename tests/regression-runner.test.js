import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, copyFile, writeFile, readFile, readdir, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const exec=promisify(execFile);
test('aggregate runner records later shards even when first shard fails',async()=>{
 const root=await mkdtemp(path.join(tmpdir(),'wv-runner-'));
 try {
  await mkdir(path.join(root,'deploy'));
  await copyFile(new URL('../deploy/test-shards.mjs',import.meta.url),path.join(root,'deploy/test-shards.mjs'));
  await copyFile(new URL('../deploy/regression-evidence.js',import.meta.url),path.join(root,'deploy/regression-evidence.js'));
  await writeFile(path.join(root,'package.json'),JSON.stringify({version:'fixture'}));
  await writeFile(path.join(root,'deploy/test-shard.mjs'),`const first=process.env.TEST_SHARD_INDEX==='1'; console.log('# tests 1\\n# pass '+(first?0:1)+'\\n# fail '+(first?1:0)+'\\n# cancelled 0\\n# skipped 0\\n# todo 0');process.exitCode=first?1:0;`);
  await assert.rejects(exec(process.execPath,['deploy/test-shards.mjs'],{cwd:root,env:{...process.env,TEST_SHARD_COUNT:'2',TEST_SHARD_TIMEOUT_MS:'5000'}}),e=>e.code===1);
  const [dir]=await readdir(path.join(root,'reports'));
  const report=JSON.parse(await readFile(path.join(root,'reports',dir,'latest-regression-summary.json'),'utf8'));
  assert.equal(report.status,'failed');assert.equal(report.results.length,2);assert.equal(report.passed,1);assert.equal(report.failed,1);assert.equal(report.results[1].code,0);
 } finally {await rm(root,{recursive:true,force:true});}
});
