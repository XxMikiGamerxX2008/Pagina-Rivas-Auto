/**
 * Notificaciones mínimas (toasts) sin dependencias externas.
 *
 * El store vive acá a propósito: `Toast.tsx` es el único consumidor y así la
 * lista de archivos de la demo queda exactamente como se acordó.
 */
import { useEffect } from "react";
import { create } from "zustand";

export type ToastKind = "success" | "error" | "info";

export interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastState {
  toasts: ToastItem[];
  push: (kind: ToastKind, message: string) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;
const AUTO_DISMISS_MS = 5000;

export const useToastStore = create<ToastState>()((set, get) => ({
  toasts: [],
  push: (kind, message) => {
    const id = nextId++;
    set({ toasts: [...get().toasts, { id, kind, message }] });
    // Autocierre: la demo no debe acumular avisos si el usuario no los lee.
    window.setTimeout(() => get().dismiss(id), AUTO_DISMISS_MS);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((toast) => toast.id !== id) }),
}));

/** API imperativa para usar fuera de componentes (hooks, mutations). */
export const toast = {
  success: (message: string) => useToastStore.getState().push("success", message),
  error: (message: string) => useToastStore.getState().push("error", message),
  info: (message: string) => useToastStore.getState().push("info", message),
};

const TOAST_TITLES: Record<ToastKind, string> = {
  success: "Listo",
  error: "No se pudo guardar",
  info: "Aviso",
};

/** Pila de avisos: se monta una sola vez en App. */
export function ToastStack() {
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);

  // Accesibilidad: los avisos se anuncian sin mover el foco del usuario.
  useEffect(() => {
    const region = document.getElementById("toast-region");
    if (region) region.setAttribute("data-count", String(toasts.length));
  }, [toasts.length]);

  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" id="toast-region" role="region" aria-label="Notificaciones">
      {toasts.map((item) => (
        <div key={item.id} className={`toast toast--${item.kind}`} role="status" aria-live="polite">
          <div className="toast__body">
            <strong className="toast__title">{TOAST_TITLES[item.kind]}</strong>
            <p className="toast__message">{item.message}</p>
          </div>
          <button
            type="button"
            className="toast__close"
            onClick={() => dismiss(item.id)}
            aria-label="Cerrar notificación"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
