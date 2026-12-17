import {isIP} from 'node:net';

/** Canonical address identity for proxy trust and rate-limit keys. */
export function normalizeAddress(value) {
  const raw=String(value||'').trim();
  if(isIP(raw)===4) return raw;
  if(isIP(raw)!==6) return null;
  // URL canonicalizes equivalent IPv6 spellings; scope is not part of the IP identity.
  const canonical=new URL(`http://[${raw.split('%')[0]}]/`).hostname.slice(1,-1);
  const mapped=/^::ffff:([0-9a-f]+):([0-9a-f]+)$/.exec(canonical);
  if(mapped){
    const hi=parseInt(mapped[1],16),lo=parseInt(mapped[2],16);
    return [hi>>8,hi&255,lo>>8,lo&255].join('.');
  }
  return canonical;
}

/** Resolve a client address without trusting spoofable forwarding headers. */
export function clientAddress(req, trustedProxies = new Set()) {
  const peer = normalizeAddress(req?.socket?.remoteAddress) || 'unknown';
  if (!trustedProxies.has(peer)) return peer;
  const forwarded = req?.headers?.['x-real-ip'];
  return typeof forwarded==='string' ? normalizeAddress(forwarded) || peer : peer;
}

/** Bounded in-memory fixed-window limiter. Returns ok, limited, or capacity. */
export function consumeWindow(map, key, {now=Date.now(), windowMs, max, capacity}) {
  let entry=map.get(key);
  if (entry && now-entry.start < windowMs) {
    entry.count++;
    return entry.count > max ? 'limited' : 'ok';
  }
  if (!entry && map.size >= capacity) {
    for (const [candidate,value] of map) {
      if (now-value.start >= windowMs) map.delete(candidate);
    }
    if (map.size >= capacity) return 'capacity';
  }
  map.set(key,{start:now,count:1});
  return 'ok';
}


/** Remove expired fixed-window identities during idle periods, not only at capacity. */
export function pruneExpiredWindows(map, {now=Date.now(), windowMs}={}) {
  let removed=0;
  for (const [key,value] of map) {
    if (now-value.start >= windowMs) {
      map.delete(key);
      removed++;
    }
  }
  return removed;
}
