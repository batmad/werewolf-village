import { zoneOf } from './interior.js';
// Presentation only: authoritative positions and collision remain on the server.
export function animatePlayers(players, cache, elapsed) {
    const dt = Number.isFinite(elapsed) ? Math.max(0, Math.min(100, elapsed)) : 16.67;
    const blend = 1 - Math.pow(.78, dt / 16.67), active = new Set();
    const result = players.map(p => {
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) {
            cache.delete(p.id);
            return p;
        }
        active.add(p.id);
        const zone = zoneOf(p);
        let c = cache.get(p.id);
        if (!c || c.zone !== zone || c.alive !== p.alive || Math.hypot(p.x - c.x, p.y - c.y) > 120) {
            c = { x: p.x, y: p.y, zone, alive: p.alive, direction: 0, distance: 0 };
            cache.set(p.id, c);
        }
        const dx = p.x - c.x, dy = p.y - c.y, remaining = Math.hypot(dx, dy);
        const moving = p.alive !== false && remaining > .5;
        if (moving) {
            const sx = dx * blend, sy = dy * blend;
            c.x += sx;
            c.y += sy;
            c.distance = (c.distance + Math.hypot(sx, sy)) % 40;
            c.direction = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0);
        }
        else {
            c.x = p.x;
            c.y = p.y;
            c.distance = 0;
        }
        return { ...p, rx: c.x, ry: c.y, direction: c.direction, moving, walkFrame: moving ? Math.floor(c.distance / 10) : 0 };
    });
    for (const id of cache.keys())
        if (!active.has(id))
            cache.delete(id);
    return result;
}
