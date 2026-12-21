/**
 * Subtle 3D tilt on pointer devices. Bails out on touch and reduced motion.
 */

export const MAX_TILT_DEG = 7;

export function computeTilt(rect, clientX, clientY, max = MAX_TILT_DEG) {
  if (!rect || rect.width === 0 || rect.height === 0) return { rotateX: 0, rotateY: 0 };
  const offsetX = (clientX - rect.left) / rect.width - 0.5;
  const offsetY = (clientY - rect.top) / rect.height - 0.5;
  return {
    rotateY: Number((offsetX * max * 2).toFixed(2)),
    rotateX: Number((-offsetY * max * 2).toFixed(2)),
  };
}

export function initTilt({ doc = document, win = window, selector = "[data-tilt]" } = {}) {
  if (typeof win.matchMedia === "function") {
    if (win.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!win.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  }

  const bind = (node) => {
    if (node.dataset.tiltBound === "true") return;
    node.dataset.tiltBound = "true";

    const reset = () => {
      node.style.transform = "";
    };

    node.addEventListener("pointermove", (event) => {
      const { rotateX, rotateY } = computeTilt(node.getBoundingClientRect(), event.clientX, event.clientY);
      node.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });

    node.addEventListener("pointerleave", reset);
    node.addEventListener("blur", reset);
  };

  const scan = () => {
    for (const node of doc.querySelectorAll(selector)) bind(node);
  };

  scan();

  // Cards are re-rendered on every filter/add: watch for new nodes.
  if (typeof win.MutationObserver === "function") {
    const observer = new win.MutationObserver(scan);
    observer.observe(doc.body, { childList: true, subtree: true });
  }
}
