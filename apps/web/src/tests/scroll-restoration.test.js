import { describe, expect, it } from "vitest";

/**
 * Recarga siempre arriba. `initScrollRestoration` apaga la restauración de
 * scroll del navegador (`history.scrollRestoration = "manual"`): Chromium
 * restaura el offset guardado tarde (cuando fuentes, fotos y stock ya dieron
 * altura al documento) y con eso pisaba el `resetScroll()` del router al
 * recargar una página scrolleada. Sin soporte del navegador, no toca nada y
 * el comportamiento del sitio queda como estaba.
 */
import { initScrollRestoration } from "../js/scroll-restoration.js";

describe("initScrollRestoration", () => {
  it("opts out of the browser scroll restoration", () => {
    const hist = { scrollRestoration: "auto" };
    initScrollRestoration({ hist });
    expect(hist.scrollRestoration).toBe("manual");
  });

  it("does nothing when the browser lacks scrollRestoration", () => {
    const hist = {};
    expect(() => initScrollRestoration({ hist })).not.toThrow();
    expect("scrollRestoration" in hist).toBe(false);
  });
});
