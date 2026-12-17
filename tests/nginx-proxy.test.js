import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('Nginx overwrites X-Real-IP instead of forwarding client-supplied value', async()=>{
  const config=await readFile(new URL('../deploy/nginx-location.conf',import.meta.url),'utf8');
  assert.match(config,/proxy_set_header\s+X-Real-IP\s+\$remote_addr\s*;/);
  assert.doesNotMatch(config,/proxy_set_header\s+X-Real-IP\s+\$http_x_real_ip\s*;/);
});
