/**
 * Guardia de rutas: si no hay sesión, redirige al login.
 * Se usa como "layout route" de react-router, envolviendo las rutas privadas.
 */
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./useAuth";

export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();

  // Mientras Supabase resuelve la sesión persistida mostramos el spinner,
  // así no hay un parpadeo de login para usuarios que ya estaban autenticados.
  if (status === "loading") {
    return (
      <div className="splash" role="status" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        <p>Verificando sesión…</p>
      </div>
    );
  }

  if (status !== "authenticated") {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
