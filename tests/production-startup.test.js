import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';

for (const enforcement of [undefined,'false','true']) {
  test(`production startup enforces safe configuration when ENFORCE_PRODUCTION_PREFLIGHT=${enforcement ?? 'unset'}`,()=>{
    const env={PATH:process.env.PATH,NODE_ENV:'production'};
    if(enforcement!==undefined)env.ENFORCE_PRODUCTION_PREFLIGHT=enforcement;
    const result=spawnSync(process.execPath,['server.js'],{
      cwd:process.cwd(),env,encoding:'utf8',timeout:5000
    });
    assert.notEqual(result.status,0);
    assert.match(result.stderr,/Unsafe production configuration/);
    assert.match(result.stderr,/STATE_BACKEND must be sqlite/);
    assert.match(result.stderr,/TRUSTED_PROXY_IPS must list/);
  });
}
