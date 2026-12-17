let adapter;
const pending = new Map();
export function installChatAdapter(next) {
    if (adapter)
        throw new Error('Chat adapter already installed');
    adapter = next;
    for (const [root, rows] of pending) {
        root.replaceChildren();
        next.render(root, rows);
    }
    pending.clear();
}
function renderRows(root, rows) {
    if (adapter) {
        adapter.render(root, rows);
        return;
    }
    pending.set(root, rows);
    root.replaceChildren();
    for (const row of rows) {
        const line = root.ownerDocument.createElement('div');
        line.textContent = row.label;
        root.append(line);
    }
    if (rows.length)
        root.scrollTop = root.scrollHeight;
}
function releaseRows(root) {
    pending.delete(root);
    if (adapter)
        adapter.release(root);
    else
        root.replaceChildren();
}
export function mountChatPanel(options) {
    const { chat, toggle, form, input, messages, send, composer } = options;
    let lastSignature = '';
    let sending = false;
    let generation = 0;
    let destroyed = false;
    const submitButton = form.querySelector('button[type="submit"], button:not([type])');
    const readDraft = () => composer ? composer.read() : input.value;
    const writeDraft = (value) => { if (composer)
        composer.write(value);
    else
        input.value = value; };
    const setBusy = (value) => { if (composer)
        composer.setSending(value);
    else if (submitButton)
        submitButton.disabled = value; };
    const onToggle = () => {
        if (destroyed)
            return;
        if (composer?.readExpanded)
            composer.setExpanded(!composer.readExpanded());
        else {
            chat.hidden = !chat.hidden;
            if (composer)
                composer.setExpanded(!chat.hidden);
            else
                toggle.setAttribute('aria-expanded', String(!chat.hidden));
        }
    };
    const onSubmit = async (event) => {
        event.preventDefault();
        if (destroyed || sending)
            return;
        const text = readDraft();
        if (!text.trim()) {
            input.focus();
            return;
        }
        const currentGeneration = generation;
        sending = true;
        setBusy(true);
        try {
            if (await send(text) && !destroyed && generation === currentGeneration && readDraft() === text)
                writeDraft('');
        }
        finally {
            if (!destroyed && generation === currentGeneration) {
                sending = false;
                setBusy(false);
            }
        }
    };
    toggle.addEventListener('click', onToggle);
    form.addEventListener('submit', onSubmit);
    return {
        render: (items) => {
            if (destroyed)
                return;
            const signature = JSON.stringify(items.map(item => item.id));
            if (signature === lastSignature)
                return;
            lastSignature = signature;
            renderRows(messages, items.map(item => ({ id: item.id, label: `${item.channel === 'wolf' ? '[Wolf] ' : item.channel === 'ghost' ? '[Ghost] ' : ''}${item.name}: ${item.text}` })));
        },
        reset: () => {
            if (destroyed)
                return;
            generation++;
            sending = false;
            lastSignature = '';
            releaseRows(messages);
            writeDraft('');
            if (!composer?.readExpanded)
                chat.hidden = true;
            if (composer)
                composer.setExpanded(false);
            else
                toggle.setAttribute('aria-expanded', 'false');
            setBusy(false);
        },
        destroy: () => {
            if (destroyed)
                return;
            destroyed = true;
            releaseRows(messages);
            generation++;
            setBusy(false);
            toggle.removeEventListener('click', onToggle);
            form.removeEventListener('submit', onSubmit);
        }
    };
}
