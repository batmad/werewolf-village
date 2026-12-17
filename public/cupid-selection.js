export class CupidSelection {
    context = '';
    generation = 0;
    first = null;
    pending = false;
    sync(context, eligible, living) {
        if (!eligible || context !== this.context) {
            this.reset();
            this.context = context;
        }
        if (this.first && !living.includes(this.first))
            this.reset();
    }
    reset() { this.first = null; this.pending = false; this.generation++; }
    choose(id) {
        if (this.pending)
            return null;
        if (!this.first || this.first === id) {
            this.first = id;
            return null;
        }
        this.pending = true;
        return { targets: [this.first, id], generation: ++this.generation };
    }
    complete(generation, success) {
        if (generation !== this.generation)
            return;
        this.pending = false;
        if (success)
            this.first = null;
    }
}
