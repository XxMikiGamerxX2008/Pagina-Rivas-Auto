/**
 * Animación de carga al entrar a la página.
 *
 * Un velo con el logo que se retira solo: cuando la app termina de arrancar
 * (o tras un techo de seguridad), el velo hace fundido y se elimina del DOM
 * para no dejar un nodo inútil ni bloquear la interacción.
 *
 * Handoff con la bienvenida (S7): mientras el velo tapa la página, el
 * timeline de `intro.js` queda en pausa y se gastaría sin verse. Por eso el
 * velo, en cuanto empieza a correrse, marca `<html data-load-veil="done">` y
 * emite `VEIL_DONE_EVENT`; la bienvenida consume ese aviso con
 * `whenVeilCleared` y recién ahí anima el logo y la leyenda.
 *
 * Con `prefers-reduced-motion`, `?intro=0` o la clase `no-intro`, el velo no
 * se anima: se retira de inmediato, igual que el escenario de bienvenida.
 */

/** Aviso en el documento de que el velo empezó a correrse. */
export const VEIL_DONE_EVENT = "eskina:veil-done";
/** Marca en `<html>` para quien arranque después del aviso. */
const VEIL_DONE_ATTR = "data-load-veil";

/** Mínimo en pantalla para que la animación se lea. */
const MIN_VISIBLE_MS = 900;
/** Techo de seguridad: nunca retener la página más que esto. */
const MAX_VISIBLE_MS = 2500;
/** Fundido del velo; el nodo se va cuando termina (ver `intro.css`). */
const FADE_MS = 500;

function announceVeilDone(doc, win) {
  doc.documentElement?.setAttribute?.(VEIL_DONE_ATTR, "done");
  if (typeof win.CustomEvent !== "function") return;
  doc.dispatchEvent(new win.CustomEvent(VEIL_DONE_EVENT));
}

/**
 * Corre `run` cuando el velo ya se está retirando: sin velo que esperar (no
 * está en el DOM o ya anunció), corre en el acto. Devuelve `cancel`.
 */
export function whenVeilCleared({ doc, run }) {
  const veiled = doc.documentElement?.getAttribute?.(VEIL_DONE_ATTR) !== "done";
  const veil = doc.getElementById("load-veil");

  if (!veiled || !veil || !veil.isConnected) {
    run();
    return () => {};
  }

  const handle = () => {
    doc.removeEventListener(VEIL_DONE_EVENT, handle);
    run();
  };
  doc.addEventListener(VEIL_DONE_EVENT, handle);

  return () => doc.removeEventListener(VEIL_DONE_EVENT, handle);
}

export function initLoadVeil({ doc, win }) {
  const veil = doc.getElementById("load-veil");
  if (!veil) {
    // Nunca hubo tapado: la página ya se puede animar.
    announceVeilDone(doc, win);
    return null;
  }

  const reduce =
    typeof win.matchMedia === "function" &&
    win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const skip = reduce || /[?&]intro=0\b/.test(win.location.search);

  let hidden = false;
  let announced = false;
  const startedAt = Date.now();

  const announceDone = () => {
    if (announced) return;
    announced = true;
    announceVeilDone(doc, win);
  };

  if (skip) {
    // Sin animación: el velo se va en el acto y la bienvenida no espera.
    veil.remove();
    announceDone();
    return { hide: () => {} };
  }

  function hide() {
    if (hidden) return;

    if (!veil.isConnected) {
      announceDone();
      return;
    }

    hidden = true;
    const wait = Math.max(0, MIN_VISIBLE_MS - (Date.now() - startedAt));

    const finish = () => {
      veil.classList.add("is-done");
      // El fundido ya arrancó: este es el momento en que la bienvenida puede
      // animar su logo sin quedar tapada.
      announceDone();
      // Después del fundido el nodo se va: no queda nada interactivo detrás.
      win.setTimeout(() => veil.remove(), FADE_MS);
    };

    // Cumplido el mínimo no hay nada que esperar: se corre en el acto (así el
    // techo de seguridad no suma un tick extra al límite de 2,5 s).
    if (wait === 0) {
      finish();
      return;
    }

    win.setTimeout(finish, wait);
  }

  // La página nunca queda atrapada: si la carga tarda, el velo se retira solo.
  win.setTimeout(hide, MAX_VISIBLE_MS);

  return { hide };
}
