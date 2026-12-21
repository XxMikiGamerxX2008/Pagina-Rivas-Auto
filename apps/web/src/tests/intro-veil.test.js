import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Handoff velo → bienvenida (S7). El velo de carga tapa la página mientras
 * carga el stock, así que el timeline de la intro solo puede arrancar cuando
 * el velo se corre. Estos tests usan dobles de `doc`/`win` (sin DOM) y un
 * timeline falso de GSAP: verifican el orden del handoff, no la animación.
 */

vi.mock("gsap", () => {
  function timeline() {
    const tl = {
      calls: [],
      played: 0,
      paused: true,
      fromTo(target, from, to, at) {
        tl.calls.push({ target, from, to, at });
        return tl;
      },
      play() {
        tl.paused = false;
        tl.played += 1;
        return tl;
      },
    };
    return tl;
  }
  return { gsap: { timeline } };
});

const { VEIL_DONE_EVENT, initLoadVeil, whenVeilCleared } = await import("../js/load-veil.js");
const { initIntro } = await import("../js/intro.js");

const VEIL_DONE_ATTR = "data-load-veil";

function createVeilNode() {
  const classes = new Set();
  return {
    id: "load-veil",
    isConnected: true,
    removed: false,
    classes,
    classList: {
      add: (name) => classes.add(name),
      contains: (name) => classes.has(name),
    },
    remove() {
      this.isConnected = false;
      this.removed = true;
    },
  };
}

function createDoc({ veil = true } = {}) {
  const listeners = new Map();
  const nodes = new Map();
  if (veil) nodes.set("load-veil", createVeilNode());
  nodes.set("site-intro", { id: "site-intro", hidden: false });

  const attributes = {};
  const root = {
    attributes,
    setAttribute(name, value) {
      attributes[name] = String(value);
    },
    getAttribute(name) {
      return attributes[name] ?? null;
    },
  };

  const doc = {
    documentElement: root,
    getElementById: (id) => nodes.get(id) ?? null,
    addEventListener(type, handler) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(handler);
    },
    removeEventListener(type, handler) {
      listeners.get(type)?.delete(handler);
    },
    dispatchEvent(event) {
      for (const handler of [...(listeners.get(event.type) ?? [])]) handler(event);
      return true;
    },
  };

  return { doc, nodes, attributes, root };
}

function createWin({ search = "", reduce = false } = {}) {
  return {
    location: { search },
    matchMedia: (query) => ({ matches: reduce && query.includes("reduce") }),
    setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
    clearTimeout: (id) => globalThis.clearTimeout(id),
    CustomEvent: globalThis.CustomEvent,
  };
}

function countVeilDone(doc) {
  const seen = [];
  doc.addEventListener(VEIL_DONE_EVENT, () => seen.push("done"));
  return seen;
}

describe("velo de carga → bienvenida (S7)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps the intro timeline parked until the veil starts clearing", () => {
    const { doc } = createDoc();
    const win = createWin();
    const done = countVeilDone(doc);

    const veil = initLoadVeil({ doc, win });
    const intro = initIntro({ doc, win });

    // La bienvenida se monta tapada: la animación todavía no corre.
    expect(intro.skipped).toBe(false);
    expect(intro.timeline.paused).toBe(true);
    expect(intro.timeline.played).toBe(0);
    expect(done).toHaveLength(0);

    veil.hide();

    // Mínimo en pantalla: antes de 900 ms no hay nada que ver.
    vi.advanceTimersByTime(899);
    expect(done).toHaveLength(0);
    expect(intro.timeline.played).toBe(0);

    // A los 900 ms el velo se corre y la animación arranca una sola vez.
    vi.advanceTimersByTime(1);
    expect(doc.getElementById("load-veil").classList.contains("is-done")).toBe(true);
    expect(done).toHaveLength(1);
    expect(intro.timeline.played).toBe(1);
    expect(intro.timeline.paused).toBe(false);
    expect(intro.timeline.calls).toHaveLength(2);

    // Ni el velo ni el aviso se repiten: ya se fue del DOM.
    vi.advanceTimersByTime(500);
    expect(doc.getElementById("load-veil").removed).toBe(true);
    expect(done).toHaveLength(1);
    expect(intro.timeline.played).toBe(1);
  });

  it("plays at once when there is no veil to wait for", () => {
    const { doc } = createDoc({ veil: false });
    const win = createWin();

    expect(initLoadVeil({ doc, win })).toBeNull();
    const intro = initIntro({ doc, win });

    expect(intro.timeline.played).toBe(1);
    expect(intro.timeline.paused).toBe(false);
  });

  it("does not wait for a veil whose handoff already happened", () => {
    const { doc, root } = createDoc();
    const win = createWin();

    root.setAttribute(VEIL_DONE_ATTR, "done");
    const intro = initIntro({ doc, win });

    expect(intro.timeline.played).toBe(1);
  });

  it("never holds the page longer than the veil ceiling", () => {
    const { doc } = createDoc();
    const win = createWin();
    const done = countVeilDone(doc);
    const runs = [];

    initLoadVeil({ doc, win });
    whenVeilCleared({ doc, run: () => runs.push("intro") });

    vi.advanceTimersByTime(2499);
    expect(done).toHaveLength(0);
    expect(runs).toHaveLength(0);

    // Techo de seguridad: el velo se retira aunque el stock no haya llegado.
    vi.advanceTimersByTime(1);
    expect(done).toHaveLength(1);
    expect(runs).toHaveLength(1);
    expect(doc.getElementById("load-veil").classList.contains("is-done")).toBe(true);
  });

  it("lets the veil go without waiting when ?intro=0 is present", () => {
    const { doc, nodes } = createDoc();
    const win = createWin({ search: "?intro=0" });
    const done = countVeilDone(doc);

    const veil = initLoadVeil({ doc, win });

    // Sin animación: el velo y la bienvenida se retiran en el acto.
    expect(nodes.get("load-veil").removed).toBe(true);
    expect(done).toHaveLength(1);
    veil.hide();
    vi.advanceTimersByTime(5000);
    expect(done).toHaveLength(1);

    const intro = initIntro({ doc, win });
    expect(intro.skipped).toBe(true);
    expect(nodes.get("site-intro").hidden).toBe(true);
  });

  it("lets the veil go without waiting with reduced motion", () => {
    const { doc, nodes } = createDoc();
    const win = createWin({ reduce: true });
    const done = countVeilDone(doc);

    initLoadVeil({ doc, win });
    expect(nodes.get("load-veil").removed).toBe(true);
    expect(done).toHaveLength(1);

    expect(initIntro({ doc, win }).skipped).toBe(true);
    expect(nodes.get("site-intro").hidden).toBe(true);
  });

  it("still honours the minimum on-screen time of the veil", () => {
    const { doc } = createDoc();
    const win = createWin();
    const done = countVeilDone(doc);

    const veil = initLoadVeil({ doc, win });

    // El stock tarda 200 ms: el velo igual se queda hasta el mínimo.
    vi.advanceTimersByTime(200);
    veil.hide();
    vi.advanceTimersByTime(699);
    expect(done).toHaveLength(0);

    vi.advanceTimersByTime(1);
    expect(done).toHaveLength(1);
  });
});
