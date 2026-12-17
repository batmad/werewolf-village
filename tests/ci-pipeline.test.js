import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const workflow=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
const compose=readFileSync(new URL('../compose.yaml',import.meta.url),'utf8');
const dockerfile=readFileSync(new URL('../Dockerfile',import.meta.url),'utf8');

test('CI regression matrix covers supported Node LTS lines',()=>{
  assert.match(workflow,/node:\s*\[22,\s*24\]/);
  assert.match(workflow,/shard:\s*\[1,\s*2,\s*3,\s*4,\s*5,\s*6\]/);
  assert.match(workflow,/npm run test:shard/);
  assert.match(workflow,/TEST_SHARD_INDEX:/);
  assert.match(workflow,/npm run check/);
});

test('container pipeline validates Compose before building and running it',()=>{
  assert.match(workflow,/docker compose config --quiet/);
  assert.match(workflow,/docker compose up --build -d/);
  assert.match(workflow,/127\.0\.0\.1:3000\/ready/);
  assert.match(workflow,/npm run smoke -- http:\/\/127\.0\.0\.1:3000/);
});

test('container pipeline captures diagnostics and cleans ephemeral resources',()=>{
  assert.match(workflow,/if:\s*failure\(\)/);
  assert.match(workflow,/docker compose logs --no-color/);
  assert.match(workflow,/docker compose down --volumes --remove-orphans/);
});

test('production runtime cannot silently omit trusted proxy configuration',()=>{
  assert.match(compose,/NODE_ENV:\s*production/);
  assert.match(compose,/TRUSTED_PROXY_IPS:\s*\$\{TRUSTED_PROXY_IPS:\?/);
  assert.match(dockerfile,/ENV NODE_ENV=production/);
});

test('container pipeline runs the production HTTP acceptance gate after smoke',()=>{
  assert.match(workflow,/npm run production:acceptance -- http:\/\/127\.0\.0\.1:3000/);
  assert.match(readFileSync(new URL('../package.json',import.meta.url),'utf8'),/production:acceptance/);
});

test('container pipeline runs authenticated multiplayer gameplay acceptance',()=>{
  assert.match(workflow,/npm run production:gameplay -- http:\/\/127\.0\.0\.1:3000/);
  assert.match(workflow,/npm run production:gameplay -- http:\/\/127\.0\.0\.1:3000 15/);
  assert.match(dockerfile,/deploy\/production-gameplay-acceptance\.mjs/);
  assert.match(readFileSync(new URL('../package.json',import.meta.url),'utf8'),/production:gameplay/);
});

test('CI verifies compiled TypeScript and runs browser acceptance',()=>{
 assert.equal(JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).devDependencies.typescript,'5.8.3');
 assert.ok(workflow.includes('npm run build:types'));
 assert.ok(workflow.includes('npm run lock:verify'));
 assert.ok(workflow.includes('git diff --exit-code -- public/'));
 assert.ok(workflow.includes('python -u deploy/browser-acceptance.py'));
 assert.ok(workflow.includes('TRUSTED_PROXY_IPS: 127.0.0.1'));
});


test('regression shards are deterministic and run the same suite on both Node versions',()=>{
  const runner=readFileSync(new URL('../deploy/test-shard.mjs',import.meta.url),'utf8');
  assert.match(runner,/\.filter\(\(_,index\)=>index%shardCount===shardIndex-1\)/);
  assert.match(runner,/--test-concurrency=/);
  assert.match(runner,/--test-timeout=/);
  assert.match(workflow,/node:\s*\[22,\s*24\]/);
});

test('browser acceptance covers both five-player lifecycle and fifteen-player all-role lobby',()=>{
  assert.match(workflow,/players:\s*\[5,\s*15\]/);
  assert.match(workflow,/python -u deploy\/browser-acceptance\.py --players \$\{\{ matrix\.players \}\}/);
  const browser=readFileSync(new URL('../deploy/browser-acceptance.py',import.meta.url),'utf8');
  assert.match(browser,/choices=\(5,15\)/);
  assert.match(browser,/if a\.players==15/);
  assert.match(browser,/exact nine-role distribution/);
});

test('default npm test command executes all isolated regression shards and records aggregate evidence',()=>{
  const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
  assert.equal(pkg.scripts.test,'node deploy/test-shards.mjs');
  const runner=readFileSync(new URL('../deploy/test-shards.mjs',import.meta.url),'utf8');
  assert.match(runner,/for\(let index=1;index<=shardCount;index\+\+\)/);
  assert.match(runner,/latest-regression-summary\.json/);
  assert.match(runner,/if\(!result\.ok\)/);
  const validator=readFileSync(new URL('../deploy/regression-evidence.js',import.meta.url),'utf8');
  assert.match(validator,/counts\.skipped===0/);
  assert.match(validator,/counts\.todo===0/);
});


test('both hosted browser gates retain separate logs and fail on runner errors',()=>{
  const acceptance=readFileSync(new URL('../.github/workflows/acceptance.yml',import.meta.url),'utf8');
  for(const yaml of [workflow,acceptance]){
    assert.match(yaml,/players:\s*\[5,\s*15\]/);
    assert.ok(yaml.includes('set -o pipefail'));
    assert.ok(yaml.includes('tee reports/browser/${{ matrix.players }}/acceptance.log'));
    assert.ok(yaml.includes('path: reports/browser/${{ matrix.players }}'));
    assert.ok(yaml.includes('if-no-files-found: error'));
  }
  assert.ok(acceptance.includes('npm run production:gameplay -- http://127.0.0.1:3000 15'));
});

test('release acceptance requires strict compilation and committed browser module parity before regression',()=>{
  const acceptance=readFileSync(new URL('../.github/workflows/acceptance.yml',import.meta.url),'utf8');
  const compile=acceptance.indexOf('npm run build:types');
  const parity=acceptance.indexOf('git diff --exit-code -- public/');
  const regression=acceptance.indexOf('  regression:');
  assert.ok(compile>=0 && parity>compile && regression>parity);
  const config=JSON.parse(readFileSync(new URL('../tsconfig.json',import.meta.url),'utf8'));
  assert.equal(config.compilerOptions.strict,true);
  assert.equal(config.compilerOptions.noEmitOnError,true);
});


test('release workflow preserves preflight evidence even on failure',()=>{
  const acceptance=readFileSync(new URL('../.github/workflows/acceptance.yml',import.meta.url),'utf8');
  assert.match(acceptance,/name: Upload preflight evidence\s+uses: actions\/upload-artifact@v4\s+if: always\(\)/);
  assert.ok(acceptance.includes('name: release-preflight-evidence'));
  assert.ok(acceptance.includes('path: artifacts/preflight/'));
  assert.ok(acceptance.includes('if-no-files-found: error'));
});


test('release browser workflow requires responsive layout evidence',()=>{
  const acceptance=readFileSync(new URL('../.github/workflows/acceptance.yml',import.meta.url),'utf8');
  assert.ok(acceptance.includes('python -u deploy/mobile-layout-fixture.py'));
  assert.ok(acceptance.includes('mobile-layout.log'));
  assert.ok(acceptance.indexOf('python -u deploy/mobile-layout-fixture.py')<acceptance.indexOf('python -u deploy/browser-acceptance.py'));
});

test('browser acceptance writes structured outcome and server diagnostics even after navigation failure',()=>{
  const browser=readFileSync(new URL('../deploy/browser-acceptance.py',import.meta.url),'utf8');
  assert.match(browser,/except Exception as exc:/);
  assert.match(browser,/status\.update\(status="failed"/);
  assert.match(browser,/finally:[\s\S]*server\.log[\s\S]*acceptance-summary\.json/);
  assert.equal((browser.match(/status\.update\(status="passed",stage="complete"\)/g)||[]).length,2);
});

test('consolidated release runs reusable acceptance and endurance before optional staging',()=>{
 const read=name=>readFileSync(new URL('../.github/workflows/'+name+'.yml',import.meta.url),'utf8');
 for(const name of ['acceptance','endurance']) assert.match(read(name),/on: \[[^\n]*workflow_call\]/);
 const release=read('release-candidate');
 assert.match(release,/uses: \.\/\.github\/workflows\/acceptance\.yml/);
 assert.match(release,/uses: \.\/\.github\/workflows\/endurance\.yml/);
 assert.match(release,/needs: \[acceptance, endurance\]/);
 assert.match(release,/deploy-staging:[\s\S]*if: github\.ref == 'refs\/heads\/main' && inputs\.deploy_free_staging == true/);
 assert.match(release,/staging:[\s\S]*always\(\)/);
 assert.match(release,/deploy-staging:[\s\S]*?environment:\s*staging/);
 assert.match(release,/staging:[\s\S]*?environment:\s*staging/);
 assert.match(release,/STAGING_ALLOWED_ORIGIN: \${\{ vars\.STAGING_ORIGIN \}\}/);
 assert.match(release,/node deploy\/staging-acceptance\.mjs "\$STAGING_ORIGIN" "\$VERSION" "\$STAGING_ALLOWED_ORIGIN"/);
 assert.match(release,/production:gameplay -- "\$STAGING_ORIGIN" 15/);
 assert.match(release,/if: always\(\)/);
});

test('Docker compiles typed browser modules with the locked frontend toolchain',()=>{
  assert.ok(dockerfile.includes('COPY src ./src'));
  assert.ok(dockerfile.includes('RUN npm run build:types && npm run build:react'));
  assert.ok(dockerfile.includes('COPY --from=frontend --chown=node:node /build/public/ ./public/'));
});


test('reusable release Docker acceptance supplies the required trusted proxy and waits for health',()=>{
  const acceptance=readFileSync(new URL('../.github/workflows/acceptance.yml',import.meta.url),'utf8');
  const docker=acceptance.slice(acceptance.indexOf('  docker:'),acceptance.indexOf('  local-https:'));
  assert.match(docker,/TRUSTED_PROXY_IPS: 127\.0\.0\.1/);
  assert.match(docker,/docker compose config --quiet/);
  assert.match(docker,/docker compose up --build -d --wait --wait-timeout 120/);
  assert.match(docker,/docker compose images/);
  assert.match(docker,/container-inspect\.json/);
  assert.match(docker,/uses: actions\/upload-artifact@v4/);
  assert.match(docker,/docker compose down -v --remove-orphans/);
});


test('release candidate aggregates hosted artifacts into a commit-bound SHA-256 evidence index',()=>{
  const release=readFileSync(new URL('../.github/workflows/release-candidate.yml',import.meta.url),'utf8');
  const helper=readFileSync(new URL('../deploy/create-evidence-index.mjs',import.meta.url),'utf8');
  assert.match(release,/  evidence:\n    if: always\(\)/);
  assert.match(release,/actions\/download-artifact@v4/);
  assert.match(release,/create-evidence-index\.mjs[\s\S]*--root=artifacts\/collected/);
  assert.match(release,/needs: \[acceptance, endurance, evidence\]/);
  assert.match(release,/needs\.acceptance\.result == 'success'/);
  assert.match(helper,/GITHUB_SHA/);
  assert.match(helper,/packageLockSha256/);
  assert.match(helper,/frozenManifestSha256/);
  assert.match(helper,/evidenceFileCount/);
});


test('release evidence aggregation fails closed on failed upstream jobs and missing artifacts',()=>{
  const release=readFileSync(new URL('../.github/workflows/release-candidate.yml',import.meta.url),'utf8');
  const helper=readFileSync(new URL('../deploy/create-evidence-index.mjs',import.meta.url),'utf8');
  assert.ok(release.indexOf('Record upstream job outcomes') < release.indexOf('Create commit-bound evidence index'));
  assert.match(release,/--upstream-status=artifacts\/release-evidence\/upstream-jobs\.json/);
  assert.match(release,/--require-artifacts=release-preflight-evidence,regression-shard-1,regression-shard-2,regression-shard-3,regression-shard-4,regression-shard-5,regression-shard-6,browser-evidence-5-players,browser-evidence-15-players,docker-acceptance-diagnostics,local-https-evidence,endurance-evidence/);
  assert.match(helper,/Upstream \$\{name\} job did not succeed/);
  assert.match(helper,/No acceptance evidence files were collected/);
  assert.match(helper,/Required evidence artifact is missing/);
  assert.match(helper,/Required evidence artifact is empty/);
});

test('staging acceptance pins validated DNS records for HTTPS transport',()=>{
  const staging=readFileSync(new URL('../deploy/staging-acceptance.mjs',import.meta.url),'utf8');
  assert.match(staging,/createPinnedLookup/);
  assert.match(staging,/lookup,/);
  assert.match(staging,/requestPinnedHttps/);
  assert.match(staging,/rejectUnauthorized:\s*true/);
  assert.match(staging,/validated DNS answer/);
});


test('release acceptance executes six regression shards in parallel and uploads one artifact per shard',()=>{
  const acceptance=readFileSync(new URL('../.github/workflows/acceptance.yml',import.meta.url),'utf8');
  const regression=acceptance.slice(acceptance.indexOf('  regression:'),acceptance.indexOf('  browser:'));
  assert.match(regression,/shard:\s*\[1,\s*2,\s*3,\s*4,\s*5,\s*6\]/);
  assert.match(regression,/TEST_SHARD_INDEX:\s*\$\{\{\s*matrix\.shard\s*\}\}/);
  assert.match(regression,/TEST_SHARD_COUNT:\s*6/);
  assert.match(regression,/npm run test:shard/);
  assert.match(regression,/name: regression-shard-\$\{\{\s*matrix\.shard\s*\}\}/);
  assert.match(regression,/if-no-files-found:\s*error/);
  assert.doesNotMatch(acceptance,/npm run check && npm run preflight && npm test/);
});
