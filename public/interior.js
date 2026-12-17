import { canInspect } from './landmarks.js';
export const zoneOf = (p) => p?.zone === 'hall' ? 'hall' : 'village';
export const sameZone = (a, b) => zoneOf(a) === zoneOf(b);
export function canViewHall(state) { return Boolean(state?.alive && canInspect(state.phase, state.players?.find(p => p.id === state.me), 'hall')); }
export function enterHall(phase, p, now) { if (zoneOf(p) !== 'village' || !canInspect(phase, p, 'hall'))
    return false; Object.assign(p, { zone: 'hall', x: 320, y: 365, moveAt: now }); return true; }
export function exitHall(p, now) { if (zoneOf(p) !== 'hall')
    return false; Object.assign(p, { zone: 'village', x: 480, y: 225, moveAt: now }); return true; }
export const hallObstacles = [[190, 177, 260, 166], [160, 216, 24, 84], [456, 216, 24, 84], [33, 191, 72, 37], [535, 191, 72, 37], [40, 275, 55, 63], [545, 275, 55, 63]];
export function hallBlocked(x, y) { return hallObstacles.some(([a, b, w, h]) => x > a - 8 && x < a + w + 8 && y > b - 8 && y < b + h + 8); }
