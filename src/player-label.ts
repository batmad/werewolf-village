/** Draw a compact, high-contrast player nameplate without exposing role data. */
export function drawPlayerLabel(ctx: CanvasRenderingContext2D, name: unknown, x: number, y: number, { self = false, online = true } = {}) {
  const label = String(name ?? '').slice(0, 24);
  const metrics = typeof ctx.measureText === 'function' ? ctx.measureText(label) : null;
  const measured = metrics && Number.isFinite(metrics.width) ? metrics.width : label.length * 7;
  const width = Math.max(34, Math.min(190, measured + 24));
  const left = x - width / 2;
  const top = y - 69;
  ctx.save();
  ctx.fillStyle = self ? '#173d39e8' : '#171b26dc';
  ctx.fillRect(left, top, width, 19);
  ctx.strokeStyle = self ? '#9ff5db' : '#ffffff45';
  ctx.lineWidth = self ? 1.5 : 1;
  ctx.strokeRect(left + .5, top + .5, width - 1, 18);
  ctx.fillStyle = online ? '#75dfa5' : '#9b9b9b';
  ctx.beginPath();
  ctx.arc(left + 8, top + 9.5, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '600 11px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#10151c';
  ctx.strokeText(label, x + 5, top + 9.5);
  ctx.fillStyle = '#fff5df';
  ctx.fillText(label, x + 5, top + 9.5);
  ctx.restore();
}
