/**
 * Estado de la sesión del administrador (supuesto S1: un solo usuario).
 *
 * Zustand en memoria: la sesión real vive en el almacenamiento de Supabase
 * (`persistSession: true`), así que un F5 la recupera vía `getSession()`.
 */
import { create } from "zustand";
import type { Session, User } from "@supabase/supabase-js";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

/** Rangos del panel: administrador edita, operario solo ve. */
export type PanelRole = "admin" | "operario";

interface AuthState {
  session: Session | null;
  user: User | null;
  status: AuthStatus;
  /** Rol del usuario conectado; null hasta que se resuelve desde profiles. */
  role: PanelRole | null;
  /** Primer evento de auth ya recibido: evita parpadear el spinner al arrancar. */
  hydrated: boolean;
  setSession: (session: Session | null) => void;
  setStatus: (status: AuthStatus) => void;
  setRole: (role: PanelRole | null) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  session: null,
  user: null,
  status: "loading",
  role: null,
  hydrated: false,
  setSession: (session) =>
    set({
      session,
      user: session?.user ?? null,
      status: session ? "authenticated" : "unauthenticated",
      hydrated: true,
    }),
  setStatus: (status) => set({ status, hydrated: true }),
  setRole: (role) => set({ role }),
  clear: () =>
    set({ session: null, user: null, status: "unauthenticated", role: null, hydrated: true }),
}));

/** Lectura por fuera de React (utilidad para guards y logs). */
export function getAuthSnapshot(): AuthState {
  return useAuthStore.getState();
}
