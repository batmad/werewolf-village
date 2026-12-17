// Fence asynchronous UI responses when the visible session changes.
export class SessionScope {
  private generation = 0;
  private controller = new AbortController();
  invalidate(): void {
    const previous = this.controller;
    this.generation++;
    this.controller = new AbortController();
    previous.abort();
  }
  async run<T>(request: (signal: AbortSignal) => Promise<T>, onError: (error: unknown) => void): Promise<T | null> {
    const generation = this.generation;
    try {
      const result = await request(this.controller.signal);
      return generation === this.generation ? result : null;
    } catch (error) {
      if (generation === this.generation) onError(error);
      return null;
    }
  }
}
