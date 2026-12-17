export function isEditing(target) {
    return Boolean(target && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName ?? '') || target.isContentEditable));
}
export function canMove(state, online, hidden, target) {
    return Boolean(state?.phase === 'day' && state.alive && online && !hidden && !isEditing(target));
}
export function movementVector(keys, stick = [0, 0]) {
    const dx = stick[0] + Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
    const dy = stick[1] + Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'));
    const length = Math.hypot(dx, dy);
    if (!Number.isFinite(length) || length <= .08)
        return null;
    return [dx / Math.max(1, length), dy / Math.max(1, length)];
}
// Never capture browser shortcuts or input-method composition as game actions.
export function gameShortcut(event) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing || event.defaultPrevented)
        return null;
    return event.key.toLowerCase();
}
