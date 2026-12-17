import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { performance } from 'node:perf_hooks';

const scenarios = [5, 10, 15];

for (const playerCount of scenarios) {
  test(`stress: ${playerCount} players connect, synchronize and reconnect concurrently`, async () => {
    const child = spawn(process.execPath, ['server.js'], {
      env: { ...process.env, PORT: '0', STATE_BACKEND: 'json', STATE_FILE: '' },
      stdio: ['ignore', 'pipe', 'inherit']
    });
    const readers = [];
    let output = '';
    const startup = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error(`server startup timeout: ${output}`)), 10000);
      child.stdout.on('data', chunk => {
        output += chunk.toString();
        const match = output.match(/Werewolf listening (\d+)/);
        if (match) { clearTimeout(timeout); resolve(`http://127.0.0.1:${match[1]}`); }
      });
      child.once('exit', code => { clearTimeout(timeout); reject(new Error(`server exited ${code}: ${output}`)); });
    });
    let url;
    try {
      url = await startup;
      async function action(name, data = {}, token = '', clientId) {
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers.Authorization = `Bearer ${token}`;
        if (clientId) headers['X-Client-Instance'] = clientId;
        const response = await fetch(`${url}/api/action`, { method: 'POST', headers, body: JSON.stringify({ action: name, ...data }) });
        const body = await response.json();
        return { response, body };
      }
      const counts = playerCount === 5
        ? { villager: 2, wolf: 1, seer: 1, doctor: 1 }
        : playerCount === 10
          ? { villager: 7, wolf: 1, seer: 1, doctor: 1 }
          : { villager: 11, wolf: 2, seer: 1, doctor: 1 };
      const host = await action('create', { name: 'Host', config: counts });
      assert.equal(host.response.status, 200);
      const clients = [host.body];
      for (let i = 1; i < playerCount; i++) {
        const joined = await action('join', { name: `Player${i}`, code: host.body.code });
        assert.equal(joined.response.status, 200);
        clients.push(joined.body);
      }
      for (const client of clients) {
        const ready = await action('ready', { ready: true }, client.token);
        assert.equal(ready.response.status, 200);
      }
      const started = await action('start', {}, host.body.token);
      assert.equal(started.response.status, 200);

      const tabIds = clients.map((_, i) => (i + 1).toString(16).padStart(32, '0'));
      async function openStream(client, tabId) {
        const response = await fetch(`${url}/api/events`, { headers: { Authorization: `Bearer ${client.token}`, 'X-Client-Instance': tabId } });
        assert.equal(response.status, 200);
        const reader = response.body.getReader();
        readers.push(reader);
        let buffer = '';
        const decoder = new TextDecoder();
        while (!buffer.includes('data: ')) {
          const chunk = await reader.read();
          assert.equal(chunk.done, false);
          buffer += decoder.decode(chunk.value, { stream: true });
        }
        const snapshot = JSON.parse(buffer.split('data: ')[1].split('\n')[0]);
        assert.equal(snapshot.players.length, playerCount);
        assert.equal(snapshot.me, client.id);
        assert.ok(snapshot.players.every(player => !Object.hasOwn(player, 'role')));
        return { reader, response };
      }

      const firstConnectAt = performance.now();
      const firstStreams = await Promise.all(clients.map((client, i) => openStream(client, tabIds[i])));
      const firstConnectMs = Math.round(performance.now() - firstConnectAt);

      const stale = await action('state', {}, clients[0].token, 'f'.repeat(32));
      assert.equal(stale.response.status, 409, 'stale tab must not issue actions');

      const reconnectAt = performance.now();
      const secondStreams = await Promise.all(clients.map((client, i) => openStream(client, tabIds[i])));
      const reconnectMs = Math.round(performance.now() - reconnectAt);

      const syncTimes = [];
      await Promise.all(clients.map(async client => {
        const start = performance.now();
        const state = await action('state', {}, client.token, tabIds[clients.indexOf(client)]);
        assert.equal(state.response.status, 200);
        assert.equal(state.body.code, host.body.code);
        syncTimes.push(performance.now() - start);
      }));
      syncTimes.sort((a, b) => a - b);
      const p95 = Math.round(syncTimes[Math.ceil(syncTimes.length * 0.95) - 1]);
      console.log(`players=${playerCount} initialSSE=${firstConnectMs}ms reconnect=${reconnectMs}ms stateP95=${p95}ms`);
      assert.equal(secondStreams.length, playerCount);
      assert.equal(firstStreams.length, playerCount);
    } finally {
      await Promise.allSettled(readers.map(reader => reader.cancel()));
      if (child.exitCode === null) {
        const exited = once(child, 'exit');
        child.kill('SIGTERM');
        await exited;
      }
    }
  });
}
