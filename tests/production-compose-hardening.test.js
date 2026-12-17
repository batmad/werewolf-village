import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=name=>readFileSync(path.join(root,name),'utf8');

test('frontend imports the stable-connection reconnect reset helper it calls',()=>{
  const app=read('public/app.js');
  assert.match(app,/import \{reconnectDelay,(?:retryAfterDelay,)?shouldResetReconnectAttempt\} from '\.\/reconnect\.js'/);
  assert.match(app,/shouldResetReconnectAttempt\(connectedAt,Date\.now\(\)\)/);
});

test('Compose hardens the app container without making persistent game data read-only',()=>{
  const compose=read('compose.yaml');
  assert.match(compose,/127\.0\.0\.1:3000:3000/);
  assert.match(compose,/volumes:\s*\n\s*- game-data:\/app\/data/);
  assert.match(compose,/read_only:\s*true/);
  assert.match(compose,/tmpfs:[\s\S]*\/tmp:rw,noexec,nosuid,size=16m/);
  assert.match(compose,/cap_drop:\s*\n\s*- ALL/);
  assert.match(compose,/pids_limit:\s*256/);
  assert.match(compose,/mem_limit:\s*512m/);
  assert.match(compose,/max-size:\s*'10m'[\s\S]*max-file:\s*'3'/);
  assert.match(compose,/stop_grace_period:\s*15s/);
});

test('Compose and image healthchecks report storage readiness, not process liveness',()=>{
  const compose=read('compose.yaml');
  const dockerfile=read('Dockerfile');
  assert.match(compose,/healthcheck:\s*\n\s+test:\s*\[.*127\.0\.0\.1:3000\/ready/);
  assert.match(dockerfile,/HEALTHCHECK[\s\S]*127\.0\.0\.1:3000\/ready/);
  assert.match(compose,/interval:\s*30s/);
  assert.match(compose,/timeout:\s*5s/);
  assert.match(compose,/retries:\s*3/);
  assert.match(compose,/start_period:\s*15s/);
});

test('production Compose requires explicit production mode and trusted proxy peers',()=>{
  const compose=read('compose.yaml');
  const dockerfile=read('Dockerfile');
  assert.match(compose,/NODE_ENV:\s*production/);
  assert.match(compose,/TRUSTED_PROXY_IPS:\s*\$\{TRUSTED_PROXY_IPS:\?/);
  assert.match(dockerfile,/ENV NODE_ENV=production/);
});

test('liveness endpoint remains separately available for process supervision',()=>{
  const server=read('server.js');
  assert.match(server,/u\.pathname===['"]\/live['"]/);
  assert.match(server,/const ok=live\|\|ready/);
});
