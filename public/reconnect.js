// Bounded exponential backoff with injectable randomness for deterministic tests.
export function reconnectDelay(attempt, random = Math.random) {
    const step = Number.isSafeInteger(attempt) && attempt > 0 ? Math.min(attempt, 8) : 0;
    const sample = Number(random());
    const unit = Number.isFinite(sample) ? Math.max(0, Math.min(1, sample)) : 0.5;
    const exponential = Math.min(10_000, 1_200 * (2 ** step));
    const jittered = Math.round(exponential * (0.8 + unit * 0.4));
    return Math.min(10_000, Math.max(1_000, jittered));
}
// Do not reset retry history on the first SSE packet: a flapping connection
// may deliver one packet and immediately close. Reset only after stability.
export function shouldResetReconnectAttempt(connectedAt, now = Date.now(), stableMs = 10_000) {
    return Number.isFinite(connectedAt) &&
        Number.isFinite(now) &&
        Number.isFinite(stableMs) &&
        connectedAt > 0 &&
        stableMs >= 0 &&
        now >= connectedAt &&
        now - connectedAt >= stableMs;
}
// Honor a server-provided Retry-After value without allowing unbounded sleeps.
// Supports RFC delta-seconds and HTTP-date forms; invalid values return null.
export function retryAfterDelay(value, now = Date.now(), maxMs = 30_000) {
    if (typeof value !== "string" || !Number.isFinite(now) || !Number.isFinite(maxMs) || maxMs < 0)
        return null;
    const header = value.trim();
    if (!header)
        return null;
    let delay;
    if (/^\d+(?:\.\d+)?$/.test(header)) {
        delay = Number(header) * 1000;
    }
    else {
        // HTTP-date values use a weekday prefix and comma; reject Date.parse's
        // permissive non-date inputs such as "-5" or "soon".
        if (!header.includes(","))
            return null;
        const timestamp = Date.parse(header);
        if (!Number.isFinite(timestamp))
            return null;
        delay = timestamp - now;
    }
    if (!Number.isFinite(delay))
        return null;
    return Math.min(maxMs, Math.max(0, Math.round(delay)));
}
