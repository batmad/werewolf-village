import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,cp,rm,writeFile,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {preflight} from '../deploy/preflight.mjs';
test('release preflight passes packaged source',async()=>{const r=await preflight(process.cwd());assert.deepEqual(r.errors,[]);assert.equal(r.passed,32);});
test('release preflight detects missing imports, wrong version and invalid atlas',async()=>{const dir=await mkdtemp(path.join(tmpdir(),'werewolf-preflight-'));try{for(const p of ['public','deploy','package.json','server.js','engine.js','storage.js','movement.js','stream.js','snapshot.js','Dockerfile','compose.yaml','DEPLOYMENT.md'])await cp(p,path.join(dir,p),{recursive:true});await rm(path.join(dir,'public/hud.js'));await writeFile(path.join(dir,'public/index.html'),'<html>wrong version</html>');await writeFile(path.join(dir,'public/assets/characters.png'),'broken');const r=await preflight(dir);for(const label of ['frontend static imports','landing version','characters.png'])assert.ok(r.errors.some(e=>e.startsWith(label+':')),label);}finally{await rm(dir,{recursive:true,force:true});}});

test('release preflight rejects Docker healthcheck that only checks process liveness',async()=>{const dir=await mkdtemp(path.join(tmpdir(),'werewolf-healthcheck-'));try{for(const p of ['public','deploy','package.json','server.js','engine.js','storage.js','movement.js','stream.js','snapshot.js','Dockerfile','compose.yaml','DEPLOYMENT.md'])await cp(p,path.join(dir,p),{recursive:true});const docker=await readFile(path.join(dir,'Dockerfile'),'utf8');await writeFile(path.join(dir,'Dockerfile'),docker.replace('/ready','/live'));const r=await preflight(dir);assert.ok(r.errors.some(e=>e.startsWith('Docker readiness probe:')));}finally{await rm(dir,{recursive:true,force:true});}});

test('release preflight rejects contradictory deployment health documentation',async()=>{const dir=await mkdtemp(path.join(tmpdir(),'werewolf-health-doc-'));try{for(const p of ['public','deploy','package.json','server.js','engine.js','storage.js','movement.js','stream.js','snapshot.js','Dockerfile','compose.yaml','DEPLOYMENT.md'])await cp(p,path.join(dir,p),{recursive:true});const guide=await readFile(path.join(dir,'DEPLOYMENT.md'),'utf8');await writeFile(path.join(dir,'DEPLOYMENT.md'),guide.replace('`GET /health` remains as a backward-compatible alias for `/ready`.','`/health` is a liveness check.'));const r=await preflight(dir);assert.ok(r.errors.some(e=>e.startsWith('Deployment health probe documentation:')));}finally{await rm(dir,{recursive:true,force:true});}});

test('release preflight detects stale current checkpoint metadata',async()=>{const dir=await mkdtemp(path.join(tmpdir(),'werewolf-stale-checkpoint-'));try{for(const p of ['public','deploy','package.json','server.js','engine.js','storage.js','movement.js','stream.js','snapshot.js','Dockerfile','compose.yaml','DEPLOYMENT.md','README.md','PROGRESS.md','CHECKPOINT.md','RELEASE_ACCEPTANCE.md'])await cp(p,path.join(dir,p),{recursive:true});const progress=await readFile(path.join(dir,'PROGRESS.md'),'utf8');await writeFile(path.join(dir,'PROGRESS.md'),progress.replaceAll('RC'+JSON.parse(await readFile(path.join(dir,'package.json'),'utf8')).version.split('-rc.')[1],'RC0.0'));const r=await preflight(dir);assert.ok(r.errors.some(e=>e.startsWith('release checkpoint version:')));}finally{await rm(dir,{recursive:true,force:true});}});


test('release preflight rejects predictable JSON snapshot temp paths',async()=>{const dir=await mkdtemp(path.join(tmpdir(),'werewolf-json-temp-'));try{for(const p of ['public','deploy','package.json','server.js','engine.js','storage.js','movement.js','stream.js','snapshot.js','Dockerfile','compose.yaml','DEPLOYMENT.md'])await cp(p,path.join(dir,p),{recursive:true});const storage=await readFile(path.join(dir,'storage.js'),'utf8');await writeFile(path.join(dir,'storage.js'),storage.replace(/const tmp=\`\$\{file\}\.\$\{process\.pid\}\.\$\{randomBytes\(8\)\.toString\('hex'\)\}\.tmp\`;/,"const tmp=file+'.tmp';"));const r=await preflight(dir);assert.ok(r.errors.some(e=>e.startsWith('JSON snapshot atomic private writes:')));}finally{await rm(dir,{recursive:true,force:true});}});


test('release preflight rejects Docker image missing shared load guard',async()=>{const dir=await mkdtemp(path.join(tmpdir(),'werewolf-docker-load-guard-'));try{for(const p of ['public','deploy','package.json','server.js','engine.js','storage.js','movement.js','stream.js','snapshot.js','Dockerfile','compose.yaml','DEPLOYMENT.md'])await cp(p,path.join(dir,p),{recursive:true});const docker=await readFile(path.join(dir,'Dockerfile'),'utf8');await writeFile(path.join(dir,'Dockerfile'),docker.replace(' deploy/load-guard.js',''));const r=await preflight(dir);assert.ok(r.errors.some(e=>e.startsWith('Docker operational scripts:')&&e.includes('deploy/load-guard.js')));}finally{await rm(dir,{recursive:true,force:true});}});

test('release preflight rejects Docker wildcard bind without explicit container mode',async()=>{const dir=await mkdtemp(path.join(tmpdir(),'werewolf-docker-bind-'));try{for(const p of ['public','deploy','package.json','server.js','engine.js','storage.js','movement.js','stream.js','snapshot.js','Dockerfile','compose.yaml','DEPLOYMENT.md'])await cp(p,path.join(dir,p),{recursive:true});const docker=await readFile(path.join(dir,'Dockerfile'),'utf8');await writeFile(path.join(dir,'Dockerfile'),docker.replace(' CONTAINERIZED=true',''));const r=await preflight(dir);assert.ok(r.errors.some(e=>e.startsWith('Docker production bind mode:')&&e.includes('CONTAINERIZED=true')));}finally{await rm(dir,{recursive:true,force:true});}});

test('release preflight rejects root container identity and missing graceful stop signal',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'werewolf-docker-identity-'));
 try{
  for(const p of ['public','deploy','package.json','server.js','engine.js','storage.js','movement.js','stream.js','snapshot.js','Dockerfile','compose.yaml','DEPLOYMENT.md'])await cp(p,path.join(dir,p),{recursive:true});
  const docker=await readFile(path.join(dir,'Dockerfile'),'utf8');
  await writeFile(path.join(dir,'Dockerfile'),docker.replace('USER node','USER root').replace('STOPSIGNAL SIGTERM',''));
  const r=await preflight(dir);
  assert.ok(r.errors.some(e=>e.startsWith('Docker non-root identity and graceful stop signal:')));
 }finally{await rm(dir,{recursive:true,force:true});}
});


test('release preflight rejects systemd service without mandatory production environment',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'werewolf-systemd-preflight-'));
 try{
  for(const p of ['public','deploy','package.json','server.js','engine.js','storage.js','movement.js','stream.js','snapshot.js','Dockerfile','compose.yaml','DEPLOYMENT.md','README.md','PROGRESS.md','CHECKPOINT.md','RELEASE_ACCEPTANCE.md'])await cp(p,path.join(dir,p),{recursive:true});
  const unit=await readFile(path.join(dir,'deploy/werewolf.service'),'utf8');
  await writeFile(path.join(dir,'deploy/werewolf.service'),unit.replace('Environment=NODE_ENV=production\n',''));
  const r=await preflight(dir);
  assert.ok(r.errors.some(e=>e.startsWith('Systemd production startup and sandbox hardening:')));
 }finally{await rm(dir,{recursive:true,force:true});}
});
