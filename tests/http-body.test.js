import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import net from 'node:net';

const ANSI = /\u001b\[[0-?]*[ -/]*[@-~]/g;

async function startServer() {
  const child = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, HOST: '127.0.0.1', PORT: '0', STATE_BACKEND: 'json', STATE_FILE: '' },
    stdio: ['ignore', 'pipe', 'inherit']
  });
  let output = '';
  try {
    const port = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`server startup timeout; output=${output}`)), 5000);
      const onData = chunk => {
        output += chunk.toString().replace(ANSI, '');
        const match = output.match(/Werewolf listening\s+(\d+)/);
        if (match) { clearTimeout(timer); resolve(Number(match[1])); }
      };
      child.stdout.on('data', onData);
      child.once('error', error => { clearTimeout(timer); reject(error); });
      child.once('exit', code => { clearTimeout(timer); reject(new Error(`server exited ${code}; output=${output}`)); });
    });
    return { child, url: `http://127.0.0.1:${port}` };
  } catch (error) {
    child.kill();
    throw error;
  }
}

test('oversized JSON body is rejected with 413 and server remains responsive', async () => {
  const { child, url } = await startServer();
  try {
    const oversized = await fetch(`${url}/api/action`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ padding: 'x'.repeat(9000) })
    });
    assert.equal(oversized.status, 413);
    const body = await oversized.json();
    assert.ok(body.error);

    const page = await fetch(url);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-type') || '', /text\/html/);
  } finally {
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  }
});


test('declared oversized Content-Length is rejected before the request body is sent', async () => {
  const { child, url } = await startServer();
  const address = new URL(url);
  try {
    const response = await new Promise((resolve, reject) => {
      const socket = net.createConnection({ host: address.hostname, port: Number(address.port) });
      let received = '';
      const timer = setTimeout(() => {
        socket.destroy();
        reject(new Error(`server waited for oversized request body: ${received}`));
      }, 2000);
      socket.on('connect', () => {
        socket.write([
          'POST /api/action HTTP/1.1',
          `Host: ${address.host}`,
          'Content-Type: application/json',
          'Content-Length: 9000',
          'Connection: close',
          '',
          ''
        ].join('\r\n'));
      });
      socket.on('data', chunk => {
        received += chunk.toString('latin1');
        const match = received.match(/^HTTP\/1\.[01] (\d{3})/);
        if (match) {
          clearTimeout(timer);
          socket.destroy();
          resolve(Number(match[1]));
        }
      });
      socket.on('error', error => {
        clearTimeout(timer);
        reject(error);
      });
      socket.on('close', () => {
        if (!received) {
          clearTimeout(timer);
          reject(new Error('server closed without an HTTP response'));
        }
      });
    });
    assert.equal(response, 413, 'declared body size must be rejected immediately');
    const page = await fetch(url);
    assert.equal(page.status, 200, 'server remains responsive after early rejection');
  } finally {
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  }
});

test('JSON endpoint rejects unsupported media types before parsing', async () => {
  const { child, url } = await startServer();
  try {
    const response = await fetch(`${url}/api/action`, {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: '{"action":"create","name":"Nope"}'
    });
    assert.equal(response.status, 415);
    assert.match((await response.json()).error, /Content-Type/);
  } finally {
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  }
});

test('JSON endpoint rejects malformed JSON without creating a room', async () => {
  const { child, url } = await startServer();
  try {
    const response = await fetch(`${url}/api/action`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"action":"create",'
    });
    assert.equal(response.status, 400);
    assert.ok((await response.json()).error);
    const page = await fetch(url);
    assert.equal(page.status, 200);
  } finally {
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  }
});


test('Expect: 100-continue oversized request is rejected without sending 100 Continue', async () => {
  const { child, url } = await startServer();
  const address = new URL(url);
  try {
    const response = await new Promise((resolve, reject) => {
      const socket = net.createConnection({ host: address.hostname, port: Number(address.port) });
      let received = '';
      const timer = setTimeout(() => {
        socket.destroy();
        reject(new Error(`server did not reject Expect request promptly: ${received}`));
      }, 2000);
      socket.on('connect', () => {
        socket.write([
          'POST /api/action HTTP/1.1',
          `Host: ${address.host}`,
          'Content-Type: application/json',
          'Content-Length: 9000',
          'Expect: 100-continue',
          'Connection: close',
          '',
          ''
        ].join('\r\n'));
      });
      socket.on('data', chunk => {
        received += chunk.toString('latin1');
        const matches = [...received.matchAll(/^HTTP\/1\.[01] (\d{3})/gm)];
        const final = matches.find(match => Number(match[1]) >= 200);
        if (final) {
          clearTimeout(timer);
          socket.destroy();
          resolve({ status: Number(final[1]), response: received });
        }
      });
      socket.on('error', error => {
        clearTimeout(timer);
        reject(error);
      });
      socket.on('close', () => {
        if (!received) {
          clearTimeout(timer);
          reject(new Error('server closed without an HTTP response'));
        }
      });
    });
    assert.equal(response.status, 413);
    assert.doesNotMatch(response.response, /100 Continue/i);
    assert.match(response.response, /Connection: close/i);
    assert.match(response.response, /Content-Security-Policy:/i);
    assert.match(response.response, /Permissions-Policy:/i);
    assert.match(response.response, /Cross-Origin-Resource-Policy: same-origin/i);
    assert.match(response.response, /Cache-Control: no-store/i);
  } finally {
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  }
});

test('Expect: 100-continue is preserved for requests within the body limit', async () => {
  const { child, url } = await startServer();
  const address = new URL(url);
  try {
    const response = await new Promise((resolve, reject) => {
      const request = net.createConnection({ host: address.hostname, port: Number(address.port) });
      let received = '';
      let sentBody = false;
      const payload = JSON.stringify({action:'create',name:'ContinueHost'});
      const timer = setTimeout(() => {
        request.destroy();
        reject(new Error(`valid Expect request timed out: ${received}`));
      }, 2500);
      request.on('connect', () => request.write([
        'POST /api/action HTTP/1.1',
        `Host: ${address.host}`,
        'Content-Type: application/json',
        `Content-Length: ${Buffer.byteLength(payload)}`,
        'Expect: 100-continue',
        'Connection: close',
        '',
        ''
      ].join('\r\n')));
      request.on('data', chunk => {
        received += chunk.toString('latin1');
        if (!sentBody && /HTTP\/1\.[01] 100 Continue/i.test(received)) {
          sentBody = true;
          request.write(payload);
        }
        if (sentBody && /HTTP\/1\.[01] 200 OK/i.test(received)) {
          clearTimeout(timer);
          request.destroy();
          resolve(received);
        }
      });
      request.on('error', error => {
        if (sentBody && /HTTP\/1\.[01] 200 OK/i.test(received)) return;
        clearTimeout(timer);
        reject(error);
      });
      request.on('close', () => {
        if (!sentBody && !/HTTP\/1\.[01] 100 Continue/i.test(received)) {
          clearTimeout(timer);
          reject(new Error(`valid request was not invited to send body: ${received}`));
        }
      });
    });
    assert.match(response, /HTTP\/1\.[01] 100 Continue/i);
    assert.match(response, /HTTP\/1\.[01] 200 OK/i);
  } finally {
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  }
});


test('chunked oversized JSON body is rejected and connection is closed', async () => {
  const { child, url } = await startServer();
  const address = new URL(url);
  try {
    const response = await new Promise((resolve, reject) => {
      const socket = net.createConnection({ host: address.hostname, port: Number(address.port) });
      let received = '';
      const timer = setTimeout(() => {
        socket.destroy();
        reject(new Error(`chunked oversized request was not rejected: ${received}`));
      }, 2500);
      socket.on('connect', () => {
        socket.write([
          'POST /api/action HTTP/1.1',
          `Host: ${address.host}`,
          'Content-Type: application/json',
          'Transfer-Encoding: chunked',
          'Connection: keep-alive',
          '',
          ''
        ].join('\r\n'));
        const body = Buffer.from(JSON.stringify({padding:'x'.repeat(9000)}));
        const chunks = [];
        for(let i=0;i<body.length;i+=1024) chunks.push(body.subarray(i,i+1024));
        for(const chunk of chunks) socket.write(`${chunk.length.toString(16)}\r\n${chunk.toString('latin1')}\r\n`);
        socket.write('0\r\n\r\n');
      });
      socket.on('data', chunk => {
        received += chunk.toString('latin1');
        const match = received.match(/^HTTP\/1\.[01] (\d{3})/);
        if (match) {
          clearTimeout(timer);
          resolve(received);
          socket.destroy();
        }
      });
      socket.on('error', error => {
        clearTimeout(timer);
        reject(error);
      });
    });
    assert.match(response, /^HTTP\/1\.[01] 413/);
    assert.match(response, /Connection: close/i);
    const page = await fetch(url);
    assert.equal(page.status, 200, 'server remains responsive after streamed body rejection');
  } finally {
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await exited;
  }
});
