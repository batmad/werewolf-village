import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=name=>readFileSync(path.join(root,name),'utf8');

test('free staging keeps the existing hardened app behind host Caddy and loopback only',()=>{
  const compose=read('compose.yaml');
  const caddy=read('deploy/free-staging/Caddyfile.example');
  const override=read('deploy/free-staging/compose.staging.yaml');
  assert.match(compose,/127\.0\.0\.1:3000:3000/);
  assert.match(compose,/TRUSTED_PROXY_IPS:\s*\$\{TRUSTED_PROXY_IPS:\?/);
  assert.match(compose,/game-data:\/app\/data/);
  assert.match(caddy,/reverse_proxy 127\.0\.0\.1:3000/);
  assert.match(caddy,/header_up X-Real-IP \{remote_host\}/);
  assert.match(override,/image:\s*werewolf-village:\$\{RELEASE_TAG:\?/);
});

test('DuckDNS updater uses HTTPS and does not expose the token in logs or argv',()=>{
  const updater=read('deploy/free-staging/duckdns-update.py');
  const service=read('deploy/free-staging/duckdns-update.service');
  assert.match(updater,/https:\/\/www\.duckdns\.org\/update/);
  assert.match(updater,/os\.environ\.get\("DUCKDNS_TOKEN"/);
  assert.match(updater,/DuckDNS update succeeded/);
  assert.doesNotMatch(updater,/print\([^\n]*DUCKDNS_TOKEN/i);
  assert.match(service,/EnvironmentFile=\/etc\/werewolf-staging\/duckdns\.env/);
  assert.match(service,/NoNewPrivileges=true/);
});

test('remote deploy validates immutable commit and archive paths, waits for readiness, and rolls back',()=>{
  const deploy=read('deploy/free-staging/deploy-remote.sh');
  assert.match(deploy,/\[\[ ! "\$SHA" =~ \^\[a-f0-9\]\{40\}\$ \]\]/);
  assert.match(deploy,/member\.issym\(\) or member\.islnk\(\)/);
  assert.match(deploy,/['"]\.\.['"] in p\.parts/);
  assert.match(deploy,/\/ready/);
  assert.match(deploy,/attempting rollback/);
  assert.doesNotMatch(deploy,/down\s+-v/);
});

test('OCI bootstrap only accepts DuckDNS hostnames and configures no public app port',()=>{
  const bootstrap=read('deploy/free-staging/bootstrap-ubuntu.sh');
  assert.match(bootstrap,/Ubuntu Server only/);
  assert.match(bootstrap,/DUCKDNS_TOKEN/);
  assert.match(bootstrap,/chmod 0600 \/etc\/werewolf-staging\/duckdns\.env/);
  assert.match(bootstrap,/ufw allow 80\/tcp/);
  assert.match(bootstrap,/ufw allow 443\/tcp/);
  assert.match(bootstrap,/Keep TCP 3000 closed publicly/);
  assert.match(bootstrap,/werewolf-staging-backup\.timer/);
  assert.doesNotMatch(bootstrap,/usermod -aG docker/);
  assert.match(bootstrap,/sudoers\.d\/werewolf-staging-deploy/);
});

test('GitHub repo bootstrap defaults to private and refuses to overwrite origin',()=>{
  const script=read('deploy/free-staging/prepare-github-repo.sh');
  assert.match(script,/gh repo create .*--private/);
  assert.match(script,/Refusing to replace it/);
});

test('release workflow deploys only after acceptance, endurance and evidence pass',()=>{
  const workflow=read('.github/workflows/release-candidate.yml');
  assert.match(workflow,/deploy_free_staging:[\s\S]*type: boolean/);
  assert.match(workflow,/deploy-staging:[\s\S]*needs: \[acceptance, endurance, evidence\]/);
  assert.match(workflow,/needs\.acceptance\.result == 'success'/);
  assert.match(workflow,/needs\.endurance\.result == 'success'/);
  assert.match(workflow,/needs\.evidence\.result == 'success'/);
  assert.match(workflow,/StrictHostKeyChecking=yes/);
  assert.match(workflow,/STAGING_SSH_PRIVATE_KEY/);
  assert.match(workflow,/STAGING_KNOWN_HOSTS/);
  assert.match(workflow,/werewolf-staging-deploy/);
  assert.match(workflow,/vars\.STAGING_ORIGIN/);
});


test('staging installs a verified online SQLite backup timer without deleting the live volume',()=>{
  const backup=read('deploy/free-staging/backup-volume.sh');
  const service=read('deploy/free-staging/backup-volume.service');
  const timer=read('deploy/free-staging/backup-volume.timer');
  assert.match(backup,/sqlite3 "\$DB" "\.backup/);
  assert.match(backup,/PRAGMA integrity_check/);
  assert.match(backup,/mtime \+7/);
  assert.doesNotMatch(backup,/docker volume rm|compose down -v/);
  assert.match(service,/ExecStart=\/usr\/local\/sbin\/werewolf-staging-backup/);
  assert.match(timer,/OnCalendar=.*03:15:00 UTC/);
});


test('public GitHub Free repositories use a protected staging environment',()=>{
  const workflow=read('.github/workflows/release-candidate.yml');
  const guide=read('FREE_STAGING.md');
  assert.match(workflow,/deploy-staging:\s*\n\s*needs:[^\n]+\n\s*environment:\s*staging/);
  assert.match(workflow,/staging:\s*\n\s*needs:[^\n]+\n\s*environment:\s*staging/);
  assert.match(workflow,/vars\.STAGING_HOST/);
  assert.match(workflow,/vars\.STAGING_USER/);
  assert.match(workflow,/vars\.STAGING_ORIGIN/);
  assert.match(workflow,/secrets\.STAGING_SSH_PRIVATE_KEY/);
  assert.match(workflow,/secrets\.STAGING_KNOWN_HOSTS/);
  assert.match(workflow,/github\.ref == 'refs\/heads\/main'/);
  assert.match(guide,/repository is public/i);
  assert.match(guide,/environment named `staging`/i);
  assert.match(guide,/restrict deployments to `main`/i);
  assert.match(guide,/STAGING_SSH_PRIVATE_KEY/);
  assert.match(guide,/STAGING_KNOWN_HOSTS/);
});
