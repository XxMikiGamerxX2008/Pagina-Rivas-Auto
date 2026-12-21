/**
 * Welcome stage: the metallic sweep on the mark and a short band that hands the
 * eye straight into the showroom photo. Section buttons live in the fixed
 * header, so they stay visible while scrolling.
 *
 * It is the first section of the page, not an overlay: there is no scroll lock
 * and no entry button, so scrolling goes straight into the showroom.
 *
 * Skipped (hidden) under `prefers-reduced-motion: reduce` or with `?intro=0`.
 *
 * Handoff (S7): el velo de carga tapa la página hasta que llega el stock, así
 * que el timeline se arma en pausa y arranca con el aviso del velo
 * (`whenVeilCleared`). Antes corría entero detrás del velo y no se veía.
 */

import { gsap } from "gsap";

import { whenVeilCleared } from "./load-veil.js";

export function shouldSkipIntro({ win = window, search = "" } = {}) {
  if (/[?&]intro=0\b/.test(search)) return true;
  if (typeof win.matchMedia !== "function") return false;
  return win.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function hideIntro(doc) {
  const intro = doc.getElementById("site-intro");
  if (intro) intro.hidden = true;
}

export function initIntro({ doc = document, win = window } = {}) {
  const intro = doc.getElementById("site-intro");
  if (!intro) return { skipped: true, reason: "missing" };

  if (shouldSkipIntro({ win, search: win.location.search })) {
    hideIntro(doc);
    return { skipped: true, reason: "reduced-motion-or-flag" };
  }

  try {
    // `paused` deja el estado inicial aplicado (logo y leyenda ocultos) pero
    // sin gastar la animación: se reproduce cuando el velo se corre.
    const timeline = gsap.timeline({ defaults: { ease: "power3.out" }, paused: true });

    timeline
      .fromTo(".brand-logo--intro", { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.7 }, 0)
      .fromTo(".intro__tagline", { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.4 }, 0.45);

    const cancel = whenVeilCleared({ doc, run: () => timeline.play() });

    return { skipped: false, timeline, cancel };
  } catch {
    return { skipped: true, reason: "error" };
  }
}

