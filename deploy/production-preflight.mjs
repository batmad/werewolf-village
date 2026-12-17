import path from 'node:path';
import { isIP } from 'node:net';
import { existsSync, realpathSync, lstatSync } from 'node:fs';

export function validateProductionEnvironment(env = process.env) {
  const errors = [];
  const host = env.HOST || '0.0.0.0';
  const backend = env.STATE_BACKEND || 'json';
  const stateFile = env.STATE_FILE || '';
  const trusted = (env.TRUSTED_PROXY_IPS || '').split(',').map(v => v.trim()).filter(Boolean);
  const port = Number(env.PORT || 3000);

  if (env.NODE_ENV !== 'production') errors.push('NODE_ENV must be production');
  if (backend !== 'sqlite') errors.push('STATE_BACKEND must be sqlite for production');
  if (!stateFile || !path.isAbsolute(stateFile)) errors.push('STATE_FILE must be an absolute persistent path');
  if (stateFile && (stateFile.split(path.sep).includes('public') || stateFile.includes('/public/'))) errors.push('STATE_FILE must not be inside public assets');
  if (stateFile) {
    const ephemeral = ['/tmp', '/var/tmp', '/run', '/dev/shm'];
    const isWithin = (candidate, dir) => { const rel = path.relative(dir, candidate); return rel === '' || (rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel)); };
    const lexicalPath = path.resolve(stateFile);
    let ancestor = path.dirname(lexicalPath);
    const suffix = [];
    while (!existsSync(ancestor) && path.dirname(ancestor) !== ancestor) { suffix.unshift(path.basename(ancestor)); ancestor = path.dirname(ancestor); }
    try {
      const resolvedParent = realpathSync(ancestor);
      const resolvedPath = path.join(resolvedParent, ...suffix, path.basename(lexicalPath));
      // Resolve the file itself too: a persistent-looking filename may be a symlink
      // directly to an ephemeral file even when its parent directory is safe.
      const fileIsSymlink = (() => { try { return lstatSync(lexicalPath).isSymbolicLink(); } catch { return false; } })();
      const actualPath = existsSync(lexicalPath) || fileIsSymlink ? realpathSync(lexicalPath) : resolvedPath;
      if (!lexicalPath.split(path.sep).includes('public') && [resolvedPath,actualPath].some(candidate=>candidate.split(path.sep).includes('public'))) errors.push('STATE_FILE must not resolve inside public assets through symlinks');
      if (ephemeral.some(dir => isWithin(lexicalPath, dir) || isWithin(resolvedPath, dir) || isWithin(actualPath, dir))) errors.push('STATE_FILE must not use an ephemeral runtime directory, including through symlinks');
    } catch {
      errors.push('STATE_FILE parent path must be resolvable');
    }
  }
  const containerized = env.CONTAINERIZED === 'true';
  if (containerized) {
    if (host !== '0.0.0.0') errors.push('CONTAINERIZED=true requires HOST=0.0.0.0 inside the container');
  } else if (!['127.0.0.1', '::1', 'localhost'].includes(host)) {
    errors.push('HOST must bind to loopback unless CONTAINERIZED=true is explicitly set');
  }
  if (!trusted.length) errors.push('TRUSTED_PROXY_IPS must list exact reverse-proxy peer IPs');
  else if (trusted.some(ip => !isIP(ip))) errors.push('TRUSTED_PROXY_IPS must contain only valid IPv4 or IPv6 addresses (no hostnames or CIDR ranges)');
  if (new Set(trusted).size !== trusted.length) errors.push('TRUSTED_PROXY_IPS must not contain duplicate addresses');
  if (!Number.isInteger(port) || port < 1 || port > 65535) errors.push('PORT must be an integer from 1 to 65535');
  return { ok: errors.length === 0, errors };
}

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  const result = validateProductionEnvironment();
  for (const error of result.errors) console.error(`FAIL ${error}`);
  if (result.ok) console.log('Production environment configuration passed');
  process.exitCode = result.ok ? 0 : 1;
}
