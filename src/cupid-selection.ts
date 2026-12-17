export class CupidSelection {
 private context = '';
 private generation = 0;
 first: string | null = null;
 pending = false;
 sync(context: string, eligible: boolean, living: string[]) {
  if (!eligible || context !== this.context) { this.reset(); this.context = context; }
  if (this.first && !living.includes(this.first)) this.reset();
 }
 reset() { this.first = null; this.pending = false; this.generation++; }
 choose(id: string): {targets: [string,string], generation: number} | null {
  if (this.pending) return null;
  if (!this.first || this.first === id) { this.first = id; return null; }
  this.pending = true; return {targets:[this.first,id],generation:++this.generation};
 }
 complete(generation: number, success: boolean) {
  if (generation !== this.generation) return;
  this.pending = false; if (success) this.first = null;
 }
}
