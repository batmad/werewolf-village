// Authoritative snapshots remain server-owned. This store is the client-side
// boundary shared by the transport controller and React presentation.
let current = Object.freeze({ snapshot: null, screen: 'home', actionHidden: true, toastHidden: true, chatHidden: true, configValid: false });
const listeners = new Set();
export const gameSession = {
  getSnapshot: () => current,
  subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  update(patch) {
    const next = { ...current, ...patch };
    if (Object.keys(next).every(key => Object.is(next[key], current[key]))) return;
    current = Object.freeze(next);
    for (const listener of [...listeners]) listener();
  }
};
export function applySessionScreen(document, screen) {
  document.getElementById('home').hidden = screen === 'game';
  document.getElementById('game').hidden = screen !== 'game';
  document.getElementById('resume').hidden = screen !== 'resume';
}

// Visibility only; content, keyboard focus and transport stay in their own services.
export function applySessionPanels(document, view) {
  const s = view.snapshot;
  document.getElementById('lobby').hidden = !s || s.phase !== 'lobby';
  document.getElementById('settings').hidden = !s || s.host !== s.me;
  document.getElementById('notice').hidden = !s || (!s.privateInfo && s.alive);
  document.getElementById('actionPanel').hidden = view.actionHidden;
  document.getElementById('toast').hidden = view.toastHidden;
  if (document.getElementById('sessionReactHost')?.dataset.renderer === 'react') document.getElementById('chat').hidden = view.chatHidden;
}
