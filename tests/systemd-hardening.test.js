import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const unit=readFileSync(new URL('../deploy/werewolf.service',import.meta.url),'utf8');

test('systemd production service validates production environment before startup',()=>{
  for(const directive of [
    'Environment=NODE_ENV=production',
    'Environment=STATE_BACKEND=sqlite',
    'Environment=STATE_FILE=/var/lib/werewolf/sessions.sqlite',
    'Environment=TRUSTED_PROXY_IPS=127.0.0.1',
    'Environment=PATH=/usr/local/bin:/usr/bin:/bin',
    'ExecStartPre=/usr/bin/env node /opt/werewolf/deploy/production-preflight.mjs'
  ])assert.ok(unit.includes(directive),`missing ${directive}`);
});

test('systemd production service is loopback-only and shuts down gracefully',()=>{
  for(const directive of ['Environment=HOST=127.0.0.1','KillSignal=SIGTERM','TimeoutStopSec=15','RestartSec=3'])
    assert.ok(unit.includes(directive),`missing ${directive}`);
  assert.ok(!unit.includes('Environment=HOST=0.0.0.0'));
});

test('systemd production service applies least-privilege sandboxing',()=>{
  for(const directive of [
    'NoNewPrivileges=true','PrivateTmp=true','PrivateDevices=true',
    'ProtectSystem=strict','ProtectHome=true','ProtectKernelTunables=true',
    'ProtectKernelModules=true','ProtectControlGroups=true','ProtectClock=true',
    'ProtectHostname=true','ProtectProc=invisible','ProcSubset=pid',
    'RestrictSUIDSGID=true','RestrictNamespaces=true','LockPersonality=true',
    'RestrictAddressFamilies=AF_UNIX AF_INET AF_INET6',
    'SystemCallArchitectures=native','ReadWritePaths=/var/lib/werewolf'
  ])assert.ok(unit.includes(directive),`missing ${directive}`);
});
