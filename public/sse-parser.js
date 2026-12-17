export function createSseParser(onEvent, { maxLineLength = 64 * 1024, maxEventLength = 256 * 1024, maxDataFields = 4096 } = {}) {
    if (typeof onEvent !== 'function')
        throw new TypeError('onEvent must be a function');
    if (!Number.isSafeInteger(maxLineLength) || maxLineLength < 1 ||
        !Number.isSafeInteger(maxEventLength) || maxEventLength < 1 ||
        !Number.isSafeInteger(maxDataFields) || maxDataFields < 1) {
        throw new RangeError('SSE parser limits must be positive safe integers');
    }
    let buffer = '';
    let skipLF = false;
    let eventName = '';
    let data = [];
    let eventLength = 0;
    function dispatch() {
        if (data.length)
            onEvent({ event: eventName || 'message', data: data.join('\n') });
        eventName = '';
        data = [];
        eventLength = 0;
    }
    function line(value) {
        if (value.length > maxLineLength)
            throw new RangeError('SSE line exceeds configured limit');
        if (value === '') {
            dispatch();
            return;
        }
        if (value.startsWith(':'))
            return;
        const colon = value.indexOf(':');
        const field = colon < 0 ? value : value.slice(0, colon);
        let content = colon < 0 ? '' : value.slice(colon + 1);
        if (content.startsWith(' '))
            content = content.slice(1);
        if (field === 'event') {
            eventLength += content.length;
            if (eventLength > maxEventLength)
                throw new RangeError('SSE event exceeds configured limit');
            eventName = content;
        }
        else if (field === 'data') {
            eventLength += content.length + (data.length ? 1 : 0);
            if (eventLength > maxEventLength)
                throw new RangeError('SSE event exceeds configured limit');
            if (data.length >= maxDataFields)
                throw new RangeError('SSE event exceeds configured data field limit');
            data.push(content);
        }
    }
    return {
        push(chunk) {
            if (typeof chunk !== 'string')
                throw new TypeError('SSE chunk must be a string');
            if (!chunk.length)
                return;
            let start = 0;
            if (skipLF) {
                if (chunk.charCodeAt(0) === 10)
                    start = 1;
                skipLF = false;
            }
            for (let i = start; i < chunk.length; i++) {
                const code = chunk.charCodeAt(i);
                if (code !== 10 && code !== 13)
                    continue;
                line(buffer + chunk.slice(start, i));
                buffer = '';
                if (code === 13) {
                    if (chunk.charCodeAt(i + 1) === 10)
                        i++;
                    else if (i === chunk.length - 1)
                        skipLF = true;
                }
                start = i + 1;
            }
            buffer += chunk.slice(start);
            if (buffer.length > maxLineLength)
                throw new RangeError('SSE line exceeds configured limit');
        },
        end() { this.reset(); },
        reset() { buffer = ''; skipLF = false; eventName = ''; data = []; eventLength = 0; }
    };
}
