export type LobbyValidationResult = {
  valid: boolean;
  total: number;
  wolves: number;
  errors: readonly string[];
};

export type LobbyPreset = {
  label: string;
};

export type LobbyFormOptions = {
  document: Document;
  root: HTMLElement;
  config: {
    counts: Record<string, number>;
    durations: Record<string, number>;
  };
  roleKeys: readonly string[];
  timerKeys: readonly string[];
  roleLabels: Record<string, string>;
  timerLabels: Record<string, string>;
  presets: Record<string, LobbyPreset>;
  getPresetCounts: (key: string) => Record<string, number>;
  validate: (config: Record<string, number>) => LobbyValidationResult;
  onPresetApplied?: (key: string) => void;
};

export type LobbyFormController = {
  readConfig: () => Record<string, number>;
  refresh: () => LobbyValidationResult | null;
  destroy: () => void;
};

export function mountLobbyForm(options: LobbyFormOptions): LobbyFormController {
  const {
    document, root, config, roleKeys, timerKeys, roleLabels, timerLabels,
    presets, getPresetCounts, validate, onPresetApplied
  } = options;
  const keys = [...roleKeys, ...timerKeys];
  const fields = new Map<string, HTMLInputElement>();
  const listeners: Array<() => void> = [];
  let destroyed = false;
  const save = document.getElementById("save") as HTMLButtonElement | null;

  const readConfig = () => Object.fromEntries(
    keys.map(key => [key, fields.get(key)?.valueAsNumber ?? Number.NaN])
  );

  const refresh = () => {
    if (destroyed) return null;
    const result = validate(readConfig());
    const summary = root.querySelector<HTMLElement>("#lobbyValidation");
    if (!summary)
      return null;
    summary.replaceChildren();
    const heading = document.createElement("strong");
    heading.textContent = `${result.total}/15 slot pemain · ${result.wolves} Werewolf`;
    summary.append(heading);
    const detail = document.createElement("span");
    detail.textContent = result.valid ? "Komposisi dan timer valid." : result.errors.join(" ");
    summary.append(detail);
    summary.dataset.valid = String(result.valid);
    if (save)
      save.disabled = !result.valid;
    return result;
  };

  root.replaceChildren();
  const presetGroup = document.createElement("div");
  presetGroup.className = "role-presets";
  presetGroup.setAttribute("aria-label", "Preset komposisi role");

  for (const [key, preset] of Object.entries(presets)) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "secondary";
    button.textContent = preset.label;
    const onClick = () => {
      if (destroyed) return;
      const counts = getPresetCounts(key);
      for (const [role, count] of Object.entries(counts)) {
        const field = fields.get(role);
        if (field)
          field.value = String(count);
      }
      refresh();
      onPresetApplied?.(key);
    };
    button.addEventListener("click", onClick);
    listeners.push(() => button.removeEventListener("click", onClick));
    presetGroup.append(button);
  }
  root.append(presetGroup);

  for (const key of keys) {
    const label = document.createElement("label");
    label.textContent = roleLabels[key] ?? timerLabels[key] ?? key;
    const input = document.createElement("input");
    input.type = "number";
    input.id = `f_${key}`;
    input.min = roleKeys.includes(key) ? "0" : "10";
    input.max = roleKeys.includes(key) ? "15" : "300";
    input.value = String(roleKeys.includes(key) ? config.counts[key] : config.durations[key]);
    const onInput = () => { refresh(); };
    input.addEventListener("input", onInput);
    listeners.push(() => input.removeEventListener("input", onInput));
    label.append(input);
    root.append(label);
    fields.set(key, input);
  }

  const summary = document.createElement("div");
  summary.id = "lobbyValidation";
  summary.className = "lobby-validation";
  summary.setAttribute("role", "status");
  summary.setAttribute("aria-live", "polite");
  root.append(summary);
  refresh();

  return {
    readConfig,
    refresh,
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      for (const remove of listeners)
        remove();
      fields.clear();
      root.replaceChildren();
    }
  };
}
