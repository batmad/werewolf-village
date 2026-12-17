import { createSseParser } from './sse-parser.js';
// Own exactly one response reader. Release it even if parsing or rendering fails.
export async function consumeSse(body, signal, onEvent, onChunk = () => { }, idleMs = 35_000) {
    if (!Number.isSafeInteger(idleMs) || idleMs < 1)
        throw new RangeError("Invalid SSE idle timeout");
    const reader = body.getReader();
    let idleTimer;
    let timedOut = false;
    const decoder = new TextDecoder();
    const parser = createSseParser(event => { if (!signal.aborted)
        onEvent(event); });
    let cancellation;
    const cancel = () => { cancellation ??= reader.cancel().catch(() => { }); };
    const arm = () => { clearTimeout(idleTimer); idleTimer = setTimeout(() => { timedOut = true; cancel(); }, idleMs); };
    signal.addEventListener('abort', cancel, { once: true });
    try {
        arm();
        while (!signal.aborted) {
            const { value, done } = await reader.read();
            if (signal.aborted)
                break;
            if (timedOut)
                throw new Error("SSE idle timeout");
            if (done) {
                parser.push(decoder.decode());
                parser.end();
                break;
            }
            if (value.byteLength)
                arm();
            parser.push(decoder.decode(value, { stream: true }));
            if (!signal.aborted)
                onChunk();
        }
    }
    finally {
        clearTimeout(idleTimer);
        signal.removeEventListener('abort', cancel);
        // Cancellation settles pending reads immediately, but the upstream cleanup
        // promise itself may never settle. Do not block reconnection on it.
        try {
            cancel();
        }
        finally {
            reader.releaseLock();
        }
    }
}
