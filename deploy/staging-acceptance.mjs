import {pathToFileURL} from 'node:url';
import {lookup as dnsLookup} from 'node:dns/promises';
import {isIP} from 'node:net';
import {request as httpsRequest} from 'node:https';

function parseHttpsOrigin(value, label) {
  let url;
  try { url = new URL(value); } catch { throw new Error(`${label} must be a valid HTTPS origin`); }
  const authority = String(value).trim().match(/^https:\/\/([^/?#]+)/i)?.[1] || '';
  if (url.protocol !== 'https:' || authority.includes('@') || String(value).includes('?') || String(value).includes('#') || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error(`${label} must be an HTTPS origin without credentials, path, query or fragment`);
  }
  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!hostname || isIP(hostname) || !hostname.includes('.') || /\.(?:localhost|local|internal|test|invalid|example)$/i.test(hostname)) {
    throw new Error(`${label} must use a public DNS hostname, not an IP or reserved local/test name`);
  }
  return {url, hostname, origin: url.origin};
}

export function stagingOrigin(value, allowedOrigin) {
  if (!allowedOrigin) throw new Error('STAGING_ALLOWED_ORIGIN must be configured in the GitHub staging environment');
  const requested = parseHttpsOrigin(value, 'Staging URL');
  const allowed = parseHttpsOrigin(allowedOrigin, 'STAGING_ALLOWED_ORIGIN');
  if (requested.origin !== allowed.origin) throw new Error('Staging URL does not exactly match STAGING_ALLOWED_ORIGIN');
  return requested.origin;
}

function isPublicAddress(address) {
  const family = isIP(address);
  if (family === 4) {
    const octets = address.split('.').map(Number);
    const [a,b,c] = octets;
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && (b === 168 || (b === 0 && c === 0) || (b === 0 && c === 2) || (b === 88 && c === 99))) return false;
    if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
    if (a === 203 && b === 0 && c === 113) return false;
    if (a === 255) return false;
    return true;
  }
  if (family === 6) {
    const ip = address.toLowerCase();
    if (ip === '::' || ip === '::1' || ip.startsWith('fc') || ip.startsWith('fd') || /^fe[89ab]/.test(ip) || ip.startsWith('ff')) return false;
    // Conservatively reject IPv4-mapped, transition, benchmarking and documentation ranges.
    if (ip.includes(':ffff:') || ip.startsWith('::ffff:') || ip.startsWith('2001:db8:') || ip.startsWith('2002:') || ip.startsWith('3fff:')) return false;
    // Conservatively exclude IETF special-purpose allocations within 2001::/23,
    // plus benchmarking and ORCHID address blocks.
    const parts = ip.split(':');
    const first = Number.parseInt(parts[0] || '0', 16);
    const second = Number.parseInt(parts[1] || '0', 16);
    if (first === 0x2001 && (second <= 0x0003 || second === 0x0010 || second === 0x0020)) return false;
    // Only globally allocated unicast space is accepted.
    return first >= 0x2000 && first <= 0x3fff;
  }
  return false;
}

async function assertPublicDns(hostname, resolver) {
  const records = await resolver(hostname, {all: true, verbatim: true});
  if (!Array.isArray(records) || records.length === 0 || records.some(record => !record || !isPublicAddress(record.address) || ![4,6].includes(record.family))) {
    throw new Error('Staging hostname must resolve only to public IP addresses');
  }
  return records;
}

// Pin every HTTPS request to the validated DNS answer. This prevents a
// second DNS resolution between validation and connection (DNS rebinding).
export function createPinnedLookup(hostname, records) {
  if (!hostname || !Array.isArray(records) || records.length === 0 ||
      records.some(record => !record || !isPublicAddress(record.address) || ![4,6].includes(record.family))) {
    throw new Error('Only validated public DNS records can be pinned');
  }
  const pinned = records.map(({address, family}) => ({address, family}));
  return (requestedHostname, options, callback) => {
    if (String(requestedHostname).toLowerCase() !== String(hostname).toLowerCase()) {
      callback(new Error('Unexpected hostname requested by pinned staging transport'));
      return;
    }
    if (options?.all) callback(null, pinned);
    else callback(null, pinned[0].address, pinned[0].family);
  };
}

function requestPinnedHttps(origin, requestPath, records) {
  const url = new URL(origin);
  const hostname = url.hostname.replace(/^\\[|\\]$/g, '');
  const lookup = createPinnedLookup(hostname, records);
  return new Promise((resolve, reject) => {
    let settled = false;
    const req = httpsRequest({
      protocol: 'https:',
      hostname,
      port: url.port ? Number(url.port) : 443,
      method: 'GET',
      path: requestPath,
      servername: hostname,
      rejectUnauthorized: true,
      lookup,
      headers: {host: url.host, accept: 'application/json, text/html;q=0.9', connection: 'close'}
    }, response => {
      const chunks = [];
      let total = 0;
      response.on('data', chunk => {
        total += chunk.length;
        if (total > 65536) {
          response.destroy(new Error('Staging response exceeded 64 KiB limit'));
          return;
        }
        chunks.push(chunk);
      });
      response.on('end', () => {
        if (settled) return;
        settled = true;
        resolve({
          status: response.statusCode || 0,
          headers: response.headers,
          body: Buffer.concat(chunks).toString('utf8')
        });
      });
    });
    req.setTimeout(7000, () => req.destroy(new Error('Staging HTTPS request timed out')));
    req.on('error', error => {
      if (settled) return;
      settled = true;
      reject(error);
    });
    req.end();
  });
}

function header(response, name) {
  return response.headers?.get?.(name) ?? response.headers?.[name.toLowerCase()];
}

async function responseBody(response) {
  if (typeof response.text === 'function') return response.text();
  return typeof response.body === 'string' ? response.body : '';
}

function healthStatus(response, body, expected) {
  if (response.status !== 200 || !/^application\/json(?:\s*;|$)/i.test(header(response, 'content-type') || '')) return false;
  try { return JSON.parse(body)?.status === expected; } catch { return false; }
}

export async function verifyStaging(value, version, request = null, options = {}) {
  const {allowedOrigin = process.env.STAGING_ALLOWED_ORIGIN, resolve = dnsLookup} = options;
  const origin = stagingOrigin(value, allowedOrigin);
  const hostname = new URL(origin).hostname.replace(/^\[|\]$/g, '');
  const records = await assertPublicDns(hostname, resolve);
  if (!version) throw new Error('Expected release version is required');
  const checks = [];
  for (const [requestPath, name, validate] of [
    ['/live','liveness',(r,b)=>healthStatus(r,b,'alive')],
    ['/ready','readiness',(r,b)=>healthStatus(r,b,'ready')],
    ['/','release identity',(r,b)=>r.status===200 && b.includes(`v${version}</p>`)],
    ['/','security headers',(r)=>r.status===200 && header(r,'x-content-type-options')==='nosniff' && !!header(r,'content-security-policy')],
    ['/api/action','method restriction',(r)=>r.status===405 && header(r,'allow')==='POST'],
  ]) {
    try {
      // Injected request functions are test-only. Production uses the pinned
      // HTTPS transport and never resolves the hostname a second time.
      const response = request
        ? await request(origin+requestPath,{redirect:'error',signal:AbortSignal.timeout(7000),pinnedAddresses:records})
        : await requestPinnedHttps(origin,requestPath,records);
      checks.push({name,ok:!!validate(response,await responseBody(response))});
    } catch { checks.push({name,ok:false}); }
  }
  return {version,origin,ok:checks.every(c=>c.ok),checks};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const report=await verifyStaging(process.argv[2],process.argv[3],null,{allowedOrigin:process.argv[4] || process.env.STAGING_ALLOWED_ORIGIN});
    console.log(JSON.stringify(report,null,2));
    process.exitCode=report.ok?0:1;
  } catch(error) { console.error(error.message); process.exitCode=1; }
}
