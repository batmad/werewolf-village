// Bound the HTTP handshake separately from the lifetime of the event stream.
export function createSseAttempt(parent, timeoutMs = 10_000) {
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1)
        throw new RangeError('Invalid SSE handshake timeout');
    const controller = new AbortController();
    const abort = () => controller.abort(parent.reason);
    let timer;
    if (parent.aborted)
        abort();
    else {
        parent.addEventListener('abort', abort, { once: true });
        timer = setTimeout(() => controller.abort(new Error('SSE handshake timeout')), timeoutMs);
    }
    return {
        signal: controller.signal,
        connected() { clearTimeout(timer); },
        close() { clearTimeout(timer); parent.removeEventListener('abort', abort); controller.abort(); }
    };
}
