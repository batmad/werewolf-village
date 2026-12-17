interface VisualSnapshot { phase?: string; matchId?: string | null; code?: string; me?: string; players?: {id:string; alive?:boolean}[]; winner?: string | null }
const VALID_PHASES = new Set(['lobby', 'night', 'day', 'vote', 'end']);

/** Derive one-shot visual feedback from two authoritative player snapshots. */
export function visualTransition(previous: VisualSnapshot | null | undefined, next: VisualSnapshot | null | undefined) {
  const phase = next && VALID_PHASES.has(next.phase ?? '') ? next.phase : 'lobby';
  if (!previous || !next) {
    return { phase, phaseChanged: false, matchChanged: false, eliminatedIds: [], winnerChanged: false };
  }
  const matchChanged = previous.matchId !== next.matchId;
  const sameMatch = !matchChanged && previous.code === next.code && previous.me === next.me;
  const before = new Map((previous.players || []).map(player => [player.id, player]));
  const eliminatedIds = sameMatch
    ? (next.players || []).filter(player => before.get(player.id)?.alive === true && player.alive === false).map(player => player.id)
    : [];
  return {
    phase,
    phaseChanged: sameMatch && previous.phase !== next.phase,
    matchChanged,
    eliminatedIds,
    winnerChanged: sameMatch && next.phase === 'end' && previous.phase !== 'end' && Boolean(next.winner)
  };
}
