import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const nginx=spawnSync('nginx',['-v'],{encoding:'utf8',timeout:3000});
const unavailable=nginx.error?.code==='ENOENT';

test('Nginx deployment snippet passes a real nginx -t syntax check', {skip:unavailable},()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'werewolf-nginx-test-'));
  try{
    for(const name of ['client-body','proxy','fastcgi','uwsgi','scgi'])mkdirSync(path.join(dir,name));
    const config=path.join(dir,'nginx.conf');
    const snippet=path.join(root,'deploy/nginx-location.conf');
    writeFileSync(config,`
worker_processes 1;
pid ${path.join(dir,'nginx.pid')};
events { worker_connections 64; }
http {
  client_body_temp_path ${path.join(dir,'client-body')};
  proxy_temp_path ${path.join(dir,'proxy')};
  fastcgi_temp_path ${path.join(dir,'fastcgi')};
  uwsgi_temp_path ${path.join(dir,'uwsgi')};
  scgi_temp_path ${path.join(dir,'scgi')};
  access_log off;
  error_log ${path.join(dir,'error.log')};
  server {
    listen 127.0.0.1:18080;
    server_name localhost;
    include ${snippet};
  }
}
`);
    const result=spawnSync('nginx',['-t','-c',config],{encoding:'utf8',timeout:5000});
    assert.equal(result.error,undefined,result.error?.message);
    assert.equal(result.status,0,`${result.stdout||''}${result.stderr||''}`);
    const source=readFileSync(snippet,'utf8');
    assert.match(source,/proxy_set_header\s+X-Real-IP\s+\$remote_addr\s*;/);
    assert.match(source,/proxy_buffering\s+off\s*;/);
    assert.match(source,/proxy_read_timeout\s+120s\s*;/);
  }finally{
    rmSync(dir,{recursive:true,force:true});
  }
});
