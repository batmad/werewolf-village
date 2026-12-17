// Fence asynchronous UI responses when the visible session changes.
export class SessionScope {
    generation = 0;
    controller = new AbortController();
    invalidate() {
        const previous = this.controller;
        this.generation++;
        this.controller = new AbortController();
        previous.abort();
    }
    async run(request, onError) {
        const generation = this.generation;
        try {
            const result = await request(this.controller.signal);
            return generation === this.generation ? result : null;
        }
        catch (error) {
            if (generation === this.generation)
                onError(error);
            return null;
        }
    }
}
