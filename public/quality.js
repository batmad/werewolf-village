export const QUALITY = Object.freeze({ low: Object.freeze({ ratio: .75, fps: 30, effects: false }), medium: Object.freeze({ ratio: 1, fps: 60, effects: true }), high: Object.freeze({ ratio: 1.5, fps: 60, effects: true }) });
export function qualityFor(name) { return Object.hasOwn(QUALITY, name) ? QUALITY[name] : QUALITY.medium; }
export function resolution(width, height, dpr, name) { const ratio = Math.min(qualityFor(name).ratio, Math.max(.5, Number(dpr) || 1)); return [Math.max(1, Math.round(width * ratio)), Math.max(1, Math.round(height * ratio))]; }
export function frameDue(now, last, name) { return now - last >= 1000 / qualityFor(name).fps - 0.5; }
/** Respect OS motion preferences without changing resolution or movement. */
export function renderQuality(name, reducedMotion) { const preset = qualityFor(name); return reducedMotion && preset.effects ? { ...preset, effects: false } : preset; }
