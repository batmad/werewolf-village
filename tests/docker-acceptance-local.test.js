import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const script=readFileSync(new URL('../deploy/docker-acceptance-local.cmd',import.meta.url),'utf8');

test('local Docker acceptance uses an isolated disposable Compose project',()=>{
  assert.match(script,/COMPOSE_PROJECT_NAME=werewolf-acceptance-%RANDOM%-%RANDOM%/);
  assert.match(script,/TRUSTED_PROXY_IPS=127\.0\.0\.1/);
  assert.match(script,/docker compose config --quiet/);
  assert.match(script,/docker compose up --build -d --wait --wait-timeout 120/);
});

test('local Docker acceptance covers HTTP, five/fifteen-player gameplay and recovery',()=>{
  assert.match(script,/npm run smoke -- http:\/\/127\.0\.0\.1:3000/);
  assert.match(script,/npm run production:acceptance -- http:\/\/127\.0\.0\.1:3000/);
  assert.match(script,/npm run production:gameplay -- http:\/\/127\.0\.0\.1:3000 5/);
  assert.match(script,/npm run production:gameplay -- http:\/\/127\.0\.0\.1:3000 15/);
  assert.match(script,/node deploy\/container-recovery-acceptance\.mjs/);
});

test('local Docker acceptance retains failure diagnostics and never deletes an existing project volume',()=>{
  assert.match(script,/docker compose ps --all/);
  assert.match(script,/docker compose logs --no-color/);
  assert.match(script,/if "%FAILED%"=="0" goto :cleanup_success/);
  assert.match(script,/docker compose down --volumes --remove-orphans/);
  assert.match(script,/isolated stack is retained for debugging/);
});


test('local Docker acceptance records preflight diagnostics before requiring Docker',()=>{
  assert.match(script,/mkdir "%EVIDENCE_DIR%"/);
  assert.match(script,/docker-version\.txt/);
  assert.match(script,/compose-version\.txt/);
  assert.match(script,/docker-info\.txt/);
  assert.match(script,/compose-resolved\.yaml/);
  assert.match(script,/port-3000\.txt/);
  assert.match(script,/docker acceptance preflight blocked/i);
});

test('local Docker acceptance records image and container inspection evidence',()=>{
  assert.match(script,/docker compose images/);
  assert.match(script,/container-inspect\.json/);
});
