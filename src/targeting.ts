export interface TargetPlayer { id: string; alive: boolean }
export interface TargetState { players?: TargetPlayer[]; me?: string; wolfTeam?: string[]; alive?: boolean; phase?: string; role?: string; round?: number; potions?: {heal?: boolean; poison?: boolean} }
// Centralize the target eligibility already enforced by the server.
export function targetsForAction(state: TargetState | null, action: string): TargetPlayer[] {
  const players = (state?.players || []).filter(player => player.alive);
  const me = state?.me;
  if (action === 'vote' || action === 'seer' || action === 'bodyguard' || action === 'hunter') {
    return players.filter(player => player.id !== me);
  }
  if (action === 'wolf') {
    const wolfTeam = new Set(state?.wolfTeam || []);
    return players.filter(player => !wolfTeam.has(player.id));
  }
  if (action === 'doctor' || action === 'witch-heal' || action === 'witch-poison' || action === 'cupid') {
    return players;
  }
  return [];
}

export function actionTargetMode(state: TargetState | null): string | null {
  if (!state?.alive) return null;
  if (state.phase === 'vote') return 'vote';
  if (state.phase !== 'night') return state.phase === 'day' && state.role === 'hunter' ? 'hunter' : null;
  if (state.role === 'wolf') return 'wolf';
  if (state.role === 'seer') return 'seer';
  if (state.role === 'doctor') return 'doctor';
  if (state.role === 'bodyguard') return 'bodyguard';
  if (state.role === 'witch') return state.potions?.heal || state.potions?.poison ? 'witch' : null;
  if (state.role === 'cupid' && state.round === 1) return 'cupid';
  if (state.role === 'hunter') return 'hunter';
  return null;
}
