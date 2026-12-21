/**
 * Autenticación del administrador (supuesto S1: email + contraseña, sin registro).
 *
 * La cuenta se crea a mano en el panel de Supabase (Authentication → Add user).
 * Acá solo se consume: `signInWithPassword`, `getSession` y `onAuthStateChange`.
 */
import { useEffect } from "react";
import { describeSupabaseError, isLocalDemo, supabase } from "../../lib/supabase";
import {
  useAuthStore,
  type AuthStatus,
  type PanelRole,
} from "../../store/useAuthStore";
import type { Session, User } from "@supabase/supabase-js";

export interface AuthResult {
  ok: boolean;
  error?: string;
}

/**
 * La demo pide un nombre de usuario (`admin`), pero Supabase Auth necesita un
 * email. Este mapeo vive en un solo lugar: si el texto no tiene `@`, se completa
 * con el dominio interno de la cuenta creada en Authentication → Users.
 */
import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_USERNAME } from "../../demo/config";

export const ADMIN_USERNAME = DEMO_ADMIN_USERNAME;
export const ADMIN_LOGIN_EMAIL = DEMO_ADMIN_EMAIL;

export function resolveAuthEmail(raw: string): string {
  const value = raw.trim();
  if (!value || value.includes("@")) return value;
  if (value === ADMIN_USERNAME) return ADMIN_LOGIN_EMAIL;
  return `${value}@eskina.local`;
}

/**
 * Guardia de módulo: la suscripción a los cambios de sesión se instala UNA vez
 * por carga de página y no se desuscribe. En una SPA de una sola ruta viva es
 * lo más simple y evita perder eventos cuando un componente se desmonta
 * (por ejemplo al pasar de `/login` a `/`).
 */
let authListenerStarted = false;

/**
 * Resuelve el rol del usuario conectado. En la demo viene en app_metadata;
 * con Supabase real lo decide la tabla profiles (migración 010): el alta en
 * Auth crea operario y el administrador se asigna en la base.
 */
async function loadRole(user: User | null): Promise<void> {
  const setRole = useAuthStore.getState().setRole;
  if (!user) {
    setRole(null);
    return;
  }

  if (isLocalDemo) {
    const role = (user.app_metadata as { eskina_role?: PanelRole } | null)?.eskina_role;
    setRole(role === "admin" ? "admin" : "operario");
    return;
  }

  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    if (error) throw error;
    setRole(data?.role === "admin" ? "admin" : "operario");
  } catch {
    // Sin perfil visible el rol más seguro es operario: solo lectura.
    setRole("operario");
  }
}

/** setSession + carga de rol: un solo punto para toda entrada de sesión. */
function applySession(session: Session | null): void {
  useAuthStore.getState().setSession(session);
  void loadRole(session?.user ?? null);
}

function startAuthListener(): void {
  if (authListenerStarted) return;
  authListenerStarted = true;

  // Sesión persistida de una carga anterior.
  void supabase.auth
    .getSession()
    .then(({ data, error }) => applySession(error ? null : data.session))
    .catch(() => applySession(null));

  // Cambios en vivo: login, logout, refresh y expiración del token.
  supabase.auth.onAuthStateChange((_event, session) => {
    applySession(session);
  });
}

/** Traduce los errores de login a mensajes útiles en español. */
export function describeAuthError(error: unknown): string {
  const message = describeSupabaseError(error);
  if (/invalid login credentials/i.test(message)) {
    // El panel pide nombre de usuario, no email (resolveAuthEmail lo resuelve).
    return "Usuario o contraseña incorrectos. Verificá los datos de la cuenta.";
  }
  if (/email not confirmed/i.test(message)) {
    return "El email de la cuenta todavía no está confirmado (Supabase → Authentication → Users).";
  }
  if (/rate limit|too many requests/i.test(message)) {
    return "Demasiados intentos seguidos. Esperá un minuto y volvé a probar.";
  }
  return message;
}

export interface UseAuthResult {
  status: AuthStatus;
  user: User | null;
  userEmail: string;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
}

export function useAuth(): UseAuthResult {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    startAuthListener();
  }, []);

  const signIn = async (email: string, password: string): Promise<AuthResult> => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: resolveAuthEmail(email),
        password,
      });
      if (error) return { ok: false, error: describeAuthError(error) };
      // Refuerzo por si el evento todavía no llegó al store.
      applySession(data.session);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: describeAuthError(error) };
    }
  };

  const signOut = async (): Promise<void> => {
    try {
      await supabase.auth.signOut();
    } catch {
      // Aunque falle la red, limpiamos el estado local: la sesión ya no es útil.
    } finally {
      useAuthStore.getState().clear();
    }
  };

  return {
    status,
    user,
    userEmail: user?.email ?? "",
    signIn,
    signOut,
  };
}
