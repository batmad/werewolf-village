export type ChatMessage = {
  id: string;
  channel: string;
  name: string;
  text: string;
};

export type ChatPanelOptions = {
  chat: HTMLElement;
  toggle: HTMLButtonElement;
  form: HTMLFormElement;
  input: HTMLInputElement;
  messages: HTMLElement;
  send: (text: string) => Promise<unknown>;
  composer?: { read: () => string; write: (value: string) => void; setSending: (value: boolean) => void; setExpanded: (value: boolean) => void; readExpanded?: () => boolean };
};

export type ChatPanelController = {
  render: (messages: readonly ChatMessage[]) => void;
  reset: () => void;
  destroy: () => void;
};

export type ChatRow = { id: string; label: string };
type ChatAdapter = { render: (root: HTMLElement, rows: readonly ChatRow[]) => void; release: (root: HTMLElement) => void };
let adapter: ChatAdapter | undefined;
const pending = new Map<HTMLElement, readonly ChatRow[]>();
export function installChatAdapter(next: ChatAdapter) {
  if (adapter) throw new Error('Chat adapter already installed');
  adapter = next;
  for (const [root, rows] of pending) {
    root.replaceChildren();
    next.render(root, rows);
  }
  pending.clear();
}
function renderRows(root: HTMLElement, rows: readonly ChatRow[]) {
  if (adapter) { adapter.render(root, rows); return; }
  pending.set(root, rows);
  root.replaceChildren();
  for (const row of rows) {
    const line = root.ownerDocument.createElement('div');
    line.textContent = row.label;
    root.append(line);
  }
  if (rows.length) root.scrollTop = root.scrollHeight;
}
function releaseRows(root: HTMLElement) {
  pending.delete(root);
  if (adapter) adapter.release(root);
  else root.replaceChildren();
}

export function mountChatPanel(options: ChatPanelOptions): ChatPanelController {
  const { chat, toggle, form, input, messages, send, composer } = options;
  let lastSignature = '';
  let sending = false;
  let generation = 0;
  let destroyed = false;
  const submitButton = form.querySelector<HTMLButtonElement>('button[type="submit"], button:not([type])');

  const readDraft = () => composer ? composer.read() : input.value;
    const writeDraft = (value: string) => { if (composer) composer.write(value); else input.value = value; };
    const setBusy = (value: boolean) => { if (composer) composer.setSending(value); else if (submitButton) submitButton.disabled = value; };
    const onToggle = () => {
    if (destroyed) return;
    if (composer?.readExpanded) composer.setExpanded(!composer.readExpanded());
    else { chat.hidden = !chat.hidden; if (composer) composer.setExpanded(!chat.hidden); else toggle.setAttribute('aria-expanded', String(!chat.hidden)); }
  };

  const onSubmit = async (event: SubmitEvent) => {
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
    } finally {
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
      if (destroyed) return;
      const signature = JSON.stringify(items.map(item => item.id));
      if (signature === lastSignature)
        return;
      lastSignature = signature;
      renderRows(messages, items.map(item => ({id: item.id, label: `${item.channel === 'wolf' ? '[Wolf] ' : item.channel === 'ghost' ? '[Ghost] ' : ''}${item.name}: ${item.text}`})));
    },
    reset: () => {
      if (destroyed) return;
      generation++;
      sending = false;
      lastSignature = '';
      releaseRows(messages);
      writeDraft('');
      if (!composer?.readExpanded) chat.hidden = true;
      if (composer) composer.setExpanded(false); else toggle.setAttribute('aria-expanded', 'false');
      setBusy(false);
    },
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      releaseRows(messages);
      generation++;
      setBusy(false);
      toggle.removeEventListener('click', onToggle);
      form.removeEventListener('submit', onSubmit);
    }
  };
}
