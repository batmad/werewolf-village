export const emotes = Object.freeze({ wave: 'Halo!', think: 'Hmm...', agree: 'Setuju', question: 'Kenapa?', laugh: 'Haha!' });
export function visibleEmote(phase, p, now = Date.now()) { return phase === 'day' && p.alive && p.emote && p.emote.until > now && Object.hasOwn(emotes, p.emote.id) ? p.emote : null; }
export function chooseEmote(phase, p, id, now = Date.now()) { if (phase !== 'day' || !p.alive || typeof id !== 'string' || !Object.hasOwn(emotes, id) || (p.emoteAt ?? -Infinity) + 3000 > now)
    return null; return { id, until: now + 2500 }; }
