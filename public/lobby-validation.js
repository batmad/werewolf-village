const ROLE_KEYS = Object.freeze([
    'villager', 'wolf', 'seer', 'doctor', 'witch', 'hunter', 'bodyguard', 'cupid', 'jester'
]);
const TIMER_KEYS = Object.freeze(['night', 'day', 'vote']);
const DEFAULT_COUNTS = Object.freeze({ villager: 2, wolf: 1, seer: 1, doctor: 1, witch: 0, hunter: 0, bodyguard: 0, cupid: 0, jester: 0 });
const DEFAULT_DURATIONS = Object.freeze({ night: 60, day: 120, vote: 30 });
// Shared normalization is used by both browser UI and authoritative server API.
export function validateLobbyConfig(input = {}) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        return Object.freeze({ valid: false, total: 0, wolves: 0, errors: Object.freeze(['Konfigurasi tidak valid.']), config: null });
    }
    const source = input;
    for (const field of ['counts', 'durations']) {
        if (Object.hasOwn(source, field) && (!source[field] || typeof source[field] !== 'object' || Array.isArray(source[field]))) {
            return Object.freeze({ valid: false, total: 0, wolves: 0, errors: Object.freeze(['Konfigurasi tidak valid.']), config: null });
        }
    }
    const countsInput = (source.counts ?? source);
    const durationsInput = (source.durations ?? source);
    const counts = {};
    const durations = {};
    const errors = [];
    let total = 0;
    for (const role of ROLE_KEYS) {
        const value = countsInput?.[role] === undefined ? DEFAULT_COUNTS[role] : countsInput[role];
        if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value > 15) {
            errors.push(`Jumlah ${role} harus bilangan bulat 0–15.`);
        }
        else {
            counts[role] = value;
            total += value;
        }
    }
    if (Object.keys(counts).length === ROLE_KEYS.length && (total < 5 || total > 15)) {
        errors.push('Jumlah pemain harus 5–15.');
    }
    const wolves = Number.isSafeInteger(counts.wolf) ? counts.wolf : 0;
    if (Object.keys(counts).length === ROLE_KEYS.length && (wolves < 1 || wolves * 2 >= total)) {
        errors.push('Werewolf minimal 1 dan harus kurang dari separuh pemain.');
    }
    for (const role of ['witch', 'cupid', 'jester']) {
        if (Number.isSafeInteger(counts[role]) && counts[role] > 1) {
            errors.push(`${role} maksimal 1 pemain.`);
        }
    }
    for (const phase of TIMER_KEYS) {
        const value = durationsInput?.[phase] === undefined ? DEFAULT_DURATIONS[phase] : durationsInput[phase];
        if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 10 || value > 300) {
            errors.push(`Timer ${phase} harus 10–300 detik.`);
        }
        else {
            durations[phase] = value;
        }
    }
    const valid = errors.length === 0;
    return Object.freeze({
        valid, total, wolves, errors: Object.freeze(errors),
        config: valid ? Object.freeze({ counts: Object.freeze(counts), n: total, durations: Object.freeze(durations) }) : null
    });
}
export { ROLE_KEYS, TIMER_KEYS, DEFAULT_COUNTS, DEFAULT_DURATIONS };
