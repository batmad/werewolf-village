// Ready-to-use role compositions for common lobby sizes.
export const ROLE_PRESETS = Object.freeze({
    classic5: Object.freeze({
        label: 'Klasik · 5 pemain',
        counts: Object.freeze({ villager: 2, wolf: 1, seer: 1, doctor: 1, witch: 0, hunter: 0, bodyguard: 0, cupid: 0, jester: 0 })
    }),
    standard8: Object.freeze({
        label: 'Standar · 8 pemain',
        counts: Object.freeze({ villager: 3, wolf: 2, seer: 1, doctor: 1, witch: 1, hunter: 0, bodyguard: 0, cupid: 0, jester: 0 })
    }),
    expanded12: Object.freeze({
        label: 'Lengkap · 12 pemain',
        counts: Object.freeze({ villager: 5, wolf: 3, seer: 1, doctor: 1, witch: 1, hunter: 1, bodyguard: 0, cupid: 0, jester: 0 })
    }),
    complete15: Object.freeze({
        label: 'Semua role · 15 pemain',
        counts: Object.freeze({ villager: 5, wolf: 3, seer: 1, doctor: 1, witch: 1, hunter: 1, bodyguard: 1, cupid: 1, jester: 1 })
    })
});
export function presetCounts(key) {
    const preset = Object.hasOwn(ROLE_PRESETS, key) ? ROLE_PRESETS[key] : undefined;
    if (!preset)
        throw new RangeError('Preset komposisi tidak dikenal');
    return { ...preset.counts };
}
