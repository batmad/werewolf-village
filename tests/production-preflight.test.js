import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateProductionEnvironment } from '../deploy/production-preflight.mjs';
import { mkdtempSync, symlinkSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';

const safe = {
  NODE_ENV: 'production', HOST: '127.0.0.1', PORT: '3000',
  STATE_BACKEND: 'sqlite', STATE_FILE: '/var/lib/werewolf/sessions.sqlite',
  TRUSTED_PROXY_IPS: '127.0.0.1'
};

test('production preflight accepts a private SQLite deployment behind loopback proxy', () => {
  assert.deepEqual(validateProductionEnvironment(safe), { ok: true, errors: [] });
});

test('production preflight rejects unsafe defaults and public state paths', () => {
  const result = validateProductionEnvironment({ ...safe, HOST: '0.0.0.0', STATE_BACKEND: 'json', STATE_FILE: '/app/public/sessions.sqlite', TRUSTED_PROXY_IPS: '' });
  assert.equal(result.ok, false);
  assert.equal(result.errors.length, 4);
});

test('production preflight rejects invalid ports and relative state paths', () => {
  const result = validateProductionEnvironment({ ...safe, PORT: '70000', STATE_FILE: 'data/sessions.sqlite' });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes('PORT must be an integer')));
  assert.ok(result.errors.some(error => error.includes('STATE_FILE must be an absolute persistent path')));
});


test('production preflight rejects proxy hostnames and CIDR ranges', () => {
  for (const proxy of ['nginx', '127.0.0.1/32', '10.0.0.1,proxy.internal']) {
    const result = validateProductionEnvironment({ ...safe, TRUSTED_PROXY_IPS: proxy });
    assert.equal(result.ok, false, `expected rejection for ${proxy}`);
    assert.ok(result.errors.some(error => error.includes('valid IPv4 or IPv6')));
  }
});

test('production preflight accepts exact IPv4 and IPv6 proxy addresses', () => {
  assert.equal(validateProductionEnvironment({ ...safe, TRUSTED_PROXY_IPS: '127.0.0.1,::1' }).ok, true);
});

test('production preflight rejects duplicate proxy addresses', () => {
  const result = validateProductionEnvironment({ ...safe, TRUSTED_PROXY_IPS: '127.0.0.1,127.0.0.1' });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes('duplicate')));
});


test('production preflight rejects ephemeral runtime storage paths', () => {
  for (const stateFile of ['/tmp/sessions.sqlite', '/var/tmp/wolf.sqlite', '/run/werewolf/state.sqlite', '/dev/shm/state.sqlite']) {
    const result = validateProductionEnvironment({ ...safe, STATE_FILE: stateFile });
    assert.equal(result.ok, false, `expected rejection for ${stateFile}`);
    assert.ok(result.errors.some(error => error.includes('ephemeral runtime directory')));
  }
});


test('production preflight rejects persistent-looking paths whose parent symlinks into ephemeral storage', () => {
  const root = mkdtempSync(pathJoin(tmpdir(), 'werewolf-proxy-path-'));
  const link = pathJoin(root, 'persistent-data');
  try {
    symlinkSync('/tmp', link, 'dir');
    const result = validateProductionEnvironment({ ...safe, STATE_FILE: pathJoin(link, 'sessions.sqlite') });
    assert.equal(result.ok, false);
    assert.ok(result.errors.some(error => error.includes('including through symlinks')));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

function pathJoin(...parts) { return parts.join('/').replace(/\\/g, '/'); }


test('production preflight rejects a database file symlink into ephemeral storage', () => {
  const root = mkdtempSync(pathJoin(tmpdir(), 'werewolf-file-link-'));
  const target = pathJoin(tmpdir(), `werewolf-ephemeral-${process.pid}.sqlite`);
  const link = pathJoin(root, 'sessions.sqlite');
  try {
    // A symlink at the file itself bypasses parent-only realpath checks.
    writeFileSync(target, 'fixture');
    symlinkSync(target, link, 'file');
    const result = validateProductionEnvironment({ ...safe, STATE_FILE: link });
    assert.equal(result.ok, false);
    assert.ok(result.errors.some(error => error.includes('including through symlinks')));
  } finally { rmSync(root, { recursive: true, force: true }); rmSync(target, { force: true }); }
});

test('production preflight rejects dangling database symlinks', () => {
  const root = mkdtempSync(pathJoin(tmpdir(), 'werewolf-dangling-link-'));
  const link = pathJoin(root, 'sessions.sqlite');
  try {
    symlinkSync('/var/lib/werewolf/missing.sqlite', link, 'file');
    const result = validateProductionEnvironment({ ...safe, STATE_FILE: link });
    assert.equal(result.ok, false);
    assert.ok(result.errors.some(error => error.includes('parent path must be resolvable')));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('production preflight accepts explicit container bind behind loopback-published proxy', () => {
  const result = validateProductionEnvironment({ ...safe, HOST: '0.0.0.0', CONTAINERIZED: 'true' });
  assert.deepEqual(result, { ok: true, errors: [] });
});

test('production preflight rejects wildcard bind without explicit container mode', () => {
  const result = validateProductionEnvironment({ ...safe, HOST: '0.0.0.0', CONTAINERIZED: 'false' });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes('HOST must bind to loopback')));
});

test('container mode requires the explicit internal wildcard bind', () => {
  const result = validateProductionEnvironment({ ...safe, HOST: '127.0.0.1', CONTAINERIZED: 'true' });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes('CONTAINERIZED=true requires HOST=0.0.0.0')));
});


test('production preflight accepts whitespace-separated exact proxy IP entries and boundary ports', () => {
  for (const port of ['1','65535']) {
    const result=validateProductionEnvironment({...safe,PORT:port,TRUSTED_PROXY_IPS:' 127.0.0.1 , ::1 '});
    assert.deepEqual(result,{ok:true,errors:[]});
  }
});

test('production preflight rejects empty and whitespace-only trusted proxy lists', () => {
  for (const trusted of ['', '   ', ', ,']) {
    const result=validateProductionEnvironment({...safe,TRUSTED_PROXY_IPS:trusted});
    assert.equal(result.ok,false);
    assert.ok(result.errors.some(error=>error.includes('TRUSTED_PROXY_IPS must list exact reverse-proxy peer IPs')));
  }
});

test('production preflight rejects malformed IPv4 and IPv6 proxy entries', () => {
  for (const proxy of ['256.1.1.1','127.0.0','2001:db8:::1','[::1]']) {
    const result=validateProductionEnvironment({...safe,TRUSTED_PROXY_IPS:proxy});
    assert.equal(result.ok,false,`expected rejection for ${proxy}`);
    assert.ok(result.errors.some(error=>error.includes('valid IPv4 or IPv6')));
  }
});

test('production preflight rejects fractional, nonnumeric and out-of-range ports', () => {
  for (const port of ['3000.5','abc','0','65536','-1']) {
    const result=validateProductionEnvironment({...safe,PORT:port});
    assert.equal(result.ok,false,`expected rejection for ${port}`);
    assert.ok(result.errors.some(error=>error.includes('PORT must be an integer')));
  }
});

test('production preflight rejects non-loopback hostnames and wildcard binds outside container mode', () => {
  for (const host of ['example.com','192.0.2.10','0.0.0.0']) {
    const result=validateProductionEnvironment({...safe,HOST:host,CONTAINERIZED:'false'});
    assert.equal(result.ok,false,`expected rejection for ${host}`);
    assert.ok(result.errors.some(error=>error.includes('HOST must bind to loopback')));
  }
});

test('production preflight rejects private-looking parent symlink into public assets',()=>{
 const root=mkdtempSync(pathJoin(tmpdir(),'wolf-public-link-'));
 try {
  const publicDir=pathJoin(root,'public');
  // The public directory can be anywhere, even in a test fixture.
  mkdirSync(publicDir);const link=pathJoin(root,'private');symlinkSync(publicDir,link,'dir');
  const result=validateProductionEnvironment({...safe,STATE_FILE:pathJoin(link,'state.sqlite')});
  assert.ok(result.errors.some(e=>e.includes('resolve inside public assets')));
 } finally {rmSync(root,{recursive:true,force:true});}
});
