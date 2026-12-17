export type ApiClientState = {
  phase?: string;
  round?: number;
  matchId?: string;
} | null;

export type ApiRequestOptions = {
  action: string;
  data?: Record<string, unknown>;
  token?: string;
  clientId?: string;
  state?: ApiClientState;
  fetcher?: typeof fetch;
  timeoutMs?: number;
  sessionSignal?: AbortSignal;
};

export async function requestApi({
  action,
  data = {},
  token = "",
  clientId = "",
  state = null,
  fetcher = fetch,
  sessionSignal,
  timeoutMs = 10_000
}: ApiRequestOptions): Promise<unknown> {
  const guardedActions = ["act", "pair", "potion", "hunt"];
  const expected = guardedActions.includes(action) && state
    ? {
        expectedPhase: state.phase,
        expectedRound: state.round,
        expectedMatchId: state.matchId
      }
    : {};

  // Use a portable controller instead of AbortSignal.any/timeout (older mobile browsers).
  const controller = new AbortController();
  const signal = controller.signal;
  const cancelSession = () => controller.abort(sessionSignal?.reason);
  const abortReason = () => signal.reason ?? new DOMException("Request cancelled", "AbortError");
  const checkAbort = () => { if (signal.aborted) throw abortReason(); };
  // Bound caller latency even when an injected transport ignores cancellation.
  const bounded = <T>(operation: Promise<T>): Promise<T> => new Promise((resolve, reject) => {
    const abort = () => reject(abortReason());
    const cleanup = () => signal.removeEventListener("abort", abort);
    operation.then(value => { cleanup(); resolve(value); }, error => { cleanup(); reject(error); });
    if (signal.aborted) abort();
    else signal.addEventListener("abort", abort, { once: true });
  });
  const timer = setTimeout(() => controller.abort(new DOMException("Request timed out", "TimeoutError")), timeoutMs);
  if (sessionSignal?.aborted) cancelSession();
  else sessionSignal?.addEventListener("abort", cancelSession, { once: true });
  try {
  checkAbort();
  const response = await bounded(fetcher("/api/action", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "X-Client-Instance": clientId
    },
    body: JSON.stringify({ ...data, action, ...expected }),
    signal
  }));

  checkAbort();
  let result: unknown;
  try {
    result = await bounded(response.json());
  } catch {
    checkAbort();
    throw new Error("Respons server tidak valid.");
  }

  checkAbort();
  if (!response.ok) {
    const message = typeof result === "object" && result !== null && "error" in result
      && typeof result.error === "string"
      ? result.error
      : `Permintaan gagal (HTTP ${response.status}).`;
    throw new Error(message);
  }

  return result;
  } finally {
    clearTimeout(timer);
    sessionSignal?.removeEventListener("abort", cancelSession);
  }
}

// A rendered action must still belong to the currently visible match context.
export function isCurrentActionContext(action: string, data: Record<string, unknown>, state: ApiClientState): boolean {
  if (!['act', 'pair', 'potion', 'hunt'].includes(action)) return true;
  if (!state) return false;
  return data.expectedMatchId === state.matchId && data.expectedPhase === state.phase
    && data.expectedRound === state.round && typeof state.matchId === 'string'
    && typeof state.phase === 'string' && typeof state.round === 'number';
}
