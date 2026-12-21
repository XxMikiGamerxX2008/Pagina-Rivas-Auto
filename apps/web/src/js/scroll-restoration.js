/**
 * Recarga siempre arriba: el navegador no restaura el scroll, el router sí.
 *
 * Chromium (Chrome/Brave) guarda el offset de scroll de la página y lo
 * restaura al recargar, pero tarde: cuando fuentes, fotos y stock ya dieron
 * altura al documento, pisando el `resetScroll()` que el router corre al
 * arrancar. Con `manual` el navegador no restaura nada y el router queda
 * como único dueño del scroll. Si la restauración llegó a aplicarse antes de
 * este módulo, igual la cubre el `resetScroll()` de `onRoute`.
 */

/**
 * Opts out of the browser's scroll restoration.
 *
 * @param {{ hist?: History }} deps History-like object; defaults to the
 *        real `window.history` so `boot()` can call it with no arguments.
 */
export function initScrollRestoration({ hist = window.history } = {}) {
  if ("scrollRestoration" in hist) hist.scrollRestoration = "manual";
}
