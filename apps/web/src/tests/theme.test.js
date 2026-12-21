import { describe, expect, it } from "vitest";

import {
  ACCENTS,
  ACCENT_KEY,
  DEFAULT_ACCENT,
  DEFAULT_MODE,
  MODES,
  MODE_KEY,
  applyTheme,
  initThemeSwitcher,
  isValidAccent,
  isValidMode,
  readStored,
  resolveAccent,
  resolveMode,
  saveStored,
  switchMode,
} from "../js/theme-switcher.js";

function createRoot() {
  const attributes = {};
  return {
    attributes,
    setAttribute(name, value) {
      attributes[name] = String(value);
    },
    getAttribute(name) {
      return attributes[name] ?? null;
    },
  };
}

function createStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
  };
}

function createModeToggle() {
  const listeners = [];
  const attributes = {};
  return {
    listeners,
    attributes,
    addEventListener(type, handler) {
      listeners.push({ type, handler });
    },
    setAttribute(name, value) {
      attributes[name] = String(value);
    },
    getAttribute(name) {
      return attributes[name] ?? null;
    },
    querySelector() {
      return null;
    },
    click() {
      for (const listener of listeners) listener.handler();
    },
  };
}

function createDoc({ modeToggle = null } = {}) {
  const dispatched = [];
  return {
    documentElement: createRoot(),
    dispatched,
    querySelector(selector) {
      if (selector === "[data-mode-toggle]") return modeToggle;
      return null;
    },
    dispatchEvent(event) {
      dispatched.push(event);
    },
  };
}

function createWin({ storage = createStorage(), prefersDark = false } = {}) {
  return {
    localStorage: storage,
    matchMedia(query) {
      return { matches: query.includes("dark") && prefersDark };
    },
    CustomEvent: class {
      constructor(type, init) {
        this.type = type;
        this.detail = init?.detail;
      }
    },
  };
}

describe("theme catalog", () => {
  it("exposes the single green accent and two modes", () => {
    expect(ACCENTS.map((item) => item.id)).toEqual(["green"]);
    expect(MODES.map((item) => item.id)).toEqual(["dark", "light"]);
  });

  it("validates unknown values", () => {
    expect(isValidAccent("green")).toBe(true);
    expect(isValidAccent("blue")).toBe(false);
    expect(isValidAccent("gold")).toBe(false);
    expect(isValidMode("light")).toBe(true);
    expect(isValidMode("sepia")).toBe(false);
  });

  it("without a stored choice the mode falls back to dark", () => {
    expect(DEFAULT_MODE).toBe("dark");
    expect(resolveMode(null, false)).toBe("dark");
    expect(resolveMode(null, true)).toBe("dark");
    // Una elección manual siempre gana sobre el default.
    expect(resolveMode("light", true)).toBe("light");
    expect(resolveMode("dark", false)).toBe("dark");
  });
});

describe("locked accent", () => {
  it("resolves to green whatever the stored value is", () => {
    expect(DEFAULT_ACCENT).toBe("green");
    for (const stored of [null, "", "nope", "red", "gold", "green"]) {
      expect(resolveAccent(stored)).toBe("green");
    }
  });

  it("never writes another accent on the root element", () => {
    for (const accent of ["red", "gold", "blue", "ultraviolet", null]) {
      const root = createRoot();
      applyTheme(root, { mode: "light" });
      expect(root.getAttribute("data-accent")).toBe("green");
      // El valor entrante no tiene efecto: el acento no se puede elegir.
      expect(resolveAccent(accent)).toBe("green");
    }
  });

  it("ignores a stored accent and leaves it untouched", () => {
    const storage = createStorage({ [ACCENT_KEY]: "red" });
    const doc = createDoc();
    const win = createWin({ storage });

    expect(initThemeSwitcher(doc, win)).toEqual({ accent: "green", mode: "dark" });
    expect(doc.documentElement.getAttribute("data-accent")).toBe("green");
    expect(storage.getItem(ACCENT_KEY)).toBe("red");
  });

  it("keeps blue when a mode change runs", () => {
    const storage = createStorage({ [ACCENT_KEY]: "red" });
    const root = createRoot();
    applyTheme(root, { mode: "dark" });

    expect(switchMode({ root, storage }, "light")).toBe("light");
    expect(root.getAttribute("data-accent")).toBe("green");
    expect(root.getAttribute("data-mode")).toBe("light");
    expect(storage.getItem(ACCENT_KEY)).toBe("red");
  });
});

describe("initThemeSwitcher", () => {
  it("keeps the mode toggle working on both axes", () => {
    const storage = createStorage({ [ACCENT_KEY]: "gold" });
    const toggle = createModeToggle();
    const doc = createDoc({ modeToggle: toggle });
    const win = createWin({ storage });

    initThemeSwitcher(doc, win);
    // Sin elección guardada el default es dark (look Rivas Auto).
    expect(doc.documentElement.getAttribute("data-mode")).toBe("dark");
    expect(toggle.listeners).toHaveLength(1);
    expect(toggle.attributes["aria-pressed"]).toBe("false");

    toggle.click();

    expect(doc.documentElement.getAttribute("data-mode")).toBe("light");
    expect(doc.documentElement.getAttribute("data-accent")).toBe("green");
    expect(storage.getItem(MODE_KEY)).toBe("light");
    expect(toggle.attributes["aria-pressed"]).toBe("true");
    expect(doc.dispatched).toHaveLength(1);
    expect(doc.dispatched[0].type).toBe("ms:modechange");
    expect(doc.dispatched[0].detail).toEqual({ mode: "light" });
  });

  it("falls back to dark even when the system prefers light", () => {
    const doc = createDoc();
    const initial = initThemeSwitcher(doc, createWin({ prefersDark: false }));

    expect(initial).toEqual({ accent: "green", mode: "dark" });
    expect(doc.documentElement.getAttribute("data-mode")).toBe("dark");
  });
});

describe("applyTheme", () => {
  it("writes both axes on the root element", () => {
    const root = createRoot();
    expect(applyTheme(root, { mode: "light" })).toEqual({ accent: "green", mode: "light" });
    expect(root.getAttribute("data-accent")).toBe("green");
    expect(root.getAttribute("data-mode")).toBe("light");

    const darkRoot = createRoot();
    expect(applyTheme(darkRoot, {})).toEqual({ accent: "green", mode: "dark" });
    expect(darkRoot.getAttribute("data-mode")).toBe("dark");
  });

  it("never applies invalid axes", () => {
    const root = createRoot();
    applyTheme(root, { mode: "sepia" });
    expect(root.getAttribute("data-accent")).toBe(DEFAULT_ACCENT);
    expect(root.getAttribute("data-mode")).toBe(DEFAULT_MODE);
  });

  it("covers both modes on the locked accent", () => {
    const combos = [];
    for (const mode of MODES) {
      const root = createRoot();
      const applied = applyTheme(root, { mode: mode.id });
      combos.push(`${applied.accent}/${applied.mode}`);
    }
    expect(new Set(combos)).toEqual(new Set(["green/dark", "green/light"]));
  });

  it("degrades gracefully when storage throws", () => {
    const root = createRoot();
    const broken = {
      getItem() {
        throw new Error("blocked");
      },
      setItem() {
        throw new Error("blocked");
      },
    };

    expect(readStored(broken, ACCENT_KEY)).toBeNull();
    expect(saveStored(broken, ACCENT_KEY, "green")).toBe(false);
    expect(switchMode({ root, storage: broken }, "dark")).toBe("dark");
    expect(root.getAttribute("data-accent")).toBe("green");
    expect(root.getAttribute("data-mode")).toBe("dark");
  });
});
