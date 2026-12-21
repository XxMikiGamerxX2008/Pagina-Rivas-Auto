/**
 * Theme system: a single accent locked to blue × 2 modes (dark / light).
 *
 * Accent  -> [data-accent] on <html>, always "blue" by product decision (S5:
 *            "sacar la opcion entre colores, solo dejarlo en azul"). Las paletas
 *            red/gold se retiraron de `variables.css` y no hay selector en el
 *            DOM. Un `ms-accent` viejo en el navegador se ignora, no se borra.
 * Mode    -> [data-mode]  on <html>, persisted independently in `ms-mode`.
 *
 * Pure functions receive `root` / `storage` so they are testable without a DOM.
 */

export const ACCENTS = [{ id: "blue", label: "Azul Corporativo" }];

export const MODES = [
  { id: "dark", label: "Oscuro" },
  { id: "light", label: "Claro" },
];

export const LOCKED_ACCENT = "blue";
export const DEFAULT_ACCENT = LOCKED_ACCENT;
export const DEFAULT_MODE = "light";
export const ACCENT_KEY = "ms-accent";
export const MODE_KEY = "ms-mode";
export const ACCENT_ATTR = "data-accent";
export const MODE_ATTR = "data-mode";

export function isValidAccent(id) {
  return ACCENTS.some((item) => item.id === id);
}

export function isValidMode(id) {
  return MODES.some((item) => item.id === id);
}

/** El acento está fijo en azul: el valor guardado se ignora, no se borra. */
export function resolveAccent(_stored) {
  return LOCKED_ACCENT;
}

/**
 * El modo por defecto sigue al sistema: sin elección guardada gana
 * prefers-color-scheme. Una elección manual (guardada) siempre gana.
 */
export function resolveMode(stored, systemPrefersDark = false) {
  if (isValidMode(stored)) return stored;
  return systemPrefersDark ? "dark" : DEFAULT_MODE;
}

export function readStored(storage, key) {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

export function saveStored(storage, key, value) {
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** Applies both axes and returns what was actually applied. */
export function applyTheme(root, { mode } = {}) {
  const resolvedAccent = resolveAccent();
  const resolvedMode = resolveMode(mode);
  root.setAttribute(ACCENT_ATTR, resolvedAccent);
  root.setAttribute(MODE_ATTR, resolvedMode);
  return { accent: resolvedAccent, mode: resolvedMode };
}

export function switchMode({ root, storage }, mode) {
  const applied = applyTheme(root, { mode });
  saveStored(storage, MODE_KEY, applied.mode);
  return applied.mode;
}

function syncModeToggle(toggle, activeMode) {
  if (!toggle) return;
  const next = activeMode === "dark" ? "light" : "dark";
  toggle.setAttribute("aria-pressed", String(activeMode === "light"));
  toggle.setAttribute("aria-label", `Cambiar a modo ${next === "light" ? "claro" : "oscuro"}`);
  const label = toggle.querySelector("[data-mode-label]");
  if (label) label.textContent = activeMode === "light" ? "Claro" : "Oscuro";
}

export function initThemeSwitcher(doc = document, win = window) {
  const root = doc.documentElement;
  const storage = win.localStorage;
  const modeToggle = doc.querySelector("[data-mode-toggle]");

  const systemPrefersDark =
    typeof win.matchMedia === "function" &&
    win.matchMedia("(prefers-color-scheme: dark)").matches;

  const initial = applyTheme(root, {
    mode: resolveMode(readStored(storage, MODE_KEY), systemPrefersDark),
  });

  syncModeToggle(modeToggle, initial.mode);

  modeToggle?.addEventListener("click", () => {
    const current = root.getAttribute(MODE_ATTR) ?? DEFAULT_MODE;
    const applied = switchMode({ root, storage }, current === "dark" ? "light" : "dark");
    syncModeToggle(modeToggle, applied);
    doc.dispatchEvent(new win.CustomEvent("ms:modechange", { detail: { mode: applied } }));
  });

  return initial;
}
