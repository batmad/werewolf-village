import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFile(path.join(root, p), 'utf8');
test('Docker stores SQLite state under the persistent application data path', async () => {
  const docker = await read('Dockerfile');
  assert.match(docker, /STATE_BACKEND=sqlite STATE_FILE=\/app\/data\/sessions\.sqlite/);
});
test('Compose mounts a named persistent volume at the SQLite data path', async () => {
  const compose = await read('compose.yaml');
  assert.match(compose, /volumes:\s*\n\s*- game-data:\/app\/data/);
  assert.match(compose, /\nvolumes:\n  game-data:/);
});
test('Compose does not publish the application port on all host interfaces', async () => {
  const compose = await read('compose.yaml');
  assert.match(compose, /127\.0\.0\.1:3000:3000/);
});
