/**
 * Encabezado del panel: marca y cierre de sesión. El selector de ubicación
 * física vive en el panel de filtros (VehiclesFilters).
 */
import { isLocalDemo } from "../lib/supabase";
import { useAuth } from "../features/auth/useAuth";
import { useAuthStore } from "../store/useAuthStore";

interface HeaderProps {
  saving: boolean;
}

export function Header({ saving }: HeaderProps) {
  const { userEmail, signOut } = useAuth();
  const role = useAuthStore((state) => state.role);

  const handleSignOut = async () => {
    await signOut();
    // RequireAuth detecta el cambio de estado y redirige a /login.
  };

  return (
    <header className="header">
      <div className="header__brand">
        <span className="header__logo" aria-hidden="true">
          E
        </span>
        <div className="header__titles">
          <div className="header__title-row">
            <h1 className="header__title">Eskina · Panel de stock</h1>
            {isLocalDemo ? (
              <span className="chip chip--demo" title="Datos guardados en este navegador">
                Demo local
              </span>
            ) : null}
          </div>
          <p className="header__subtitle">
            {saving
              ? "Guardando cambios…"
              : role === "operario"
                ? "Consulta de stock (solo lectura)"
                : "Gestión de stock por ubicación física"}
          </p>
        </div>
      </div>

      <div className="header__controls">
        <div className="header__user">
          {role ? (
            <span className={`chip ${role === "admin" ? "chip--admin" : "chip--operario"}`}>
              {role === "admin" ? "Administrador" : "Operario"}
            </span>
          ) : null}
          <span className="header__email" title={userEmail}>
            {userEmail}
          </span>
          <button type="button" className="button button--ghost" onClick={() => void handleSignOut()}>
            Salir
          </button>
        </div>
      </div>
    </header>
  );
}
