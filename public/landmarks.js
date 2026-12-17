// Shared public landmarks. Decorative interactions never grant gameplay advantages.
export const landmarks = Object.freeze([
    { id: 'hall', name: 'Balai Desa', x: 480, y: 225, description: 'Tempat warga bermusyawarah. Voting mengikuti jadwal permainan.' },
    { id: 'fountain', name: 'Air Mancur', x: 470, y: 410, description: 'Air mengalir di tengah Ravenwood. Tidak ada petunjuk rahasia di sini.' },
    { id: 'bench', name: 'Bangku Taman', x: 584, y: 430, description: 'Bangku kayu untuk beristirahat di sela diskusi warga.' },
    { id: 'garden', name: 'Kebun Bunga', x: 170, y: 245, description: 'Bunga menghiasi halaman rumah warga.' },
    { id: 'lantern', name: 'Lentera Desa', x: 660, y: 465, description: 'Lentera menerangi jalan ketika malam tiba.' }
].map(item => Object.freeze(item)));
export const interactionRadius = 48;
export function nearestLandmark(player) { if (!player || !Number.isFinite(player.x) || !Number.isFinite(player.y))
    return null; return landmarks.map(item => ({ item, d: Math.hypot(player.x - item.x, player.y - item.y) })).filter(v => v.d <= interactionRadius).sort((a, b) => a.d - b.d)[0]?.item ?? null; }
export function canInspect(phase, player, id) { const item = landmarks.find(v => v.id === id); return phase === 'day' && player?.alive && item && Math.hypot(player.x - item.x, player.y - item.y) <= interactionRadius ? item : null; }
