// Per-connection snapshot deduplication; no private state shared across players.
export function nextPacket(stream, snapshot, now = Date.now(), heartbeatMs = 10000) {
 const serialized = JSON.stringify(snapshot);
 if (stream.lastSnapshot !== serialized) {
  stream.lastSnapshot = serialized; stream.lastSentAt = now;
  return `data: ${serialized}\n\n`;
 }
 if (now - stream.lastSentAt >= heartbeatMs) {
  stream.lastSentAt = now; return ': heartbeat\n\n';
 }
 return null;
}


// Called when the room revision is unchanged and no time-based field can have expired.
export function heartbeatPacket(stream, now=Date.now(), heartbeatMs=10000) {
  if (stream.lastSentAt===undefined || now-stream.lastSentAt<heartbeatMs) return null;
  stream.lastSentAt=now;
  return ': heartbeat\n\n';
}


// Avoid constructing a personalized view when neither room state nor time-based fields changed.
export function snapshotRefreshDue(stream, revision, now=Date.now()) {
  return stream.revision!==revision || now>=(stream.refreshAt??0);
}
