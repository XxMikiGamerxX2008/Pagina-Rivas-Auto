/**
 * Pantalla de login del administrador.
 * Sin registro ni recuperación de contraseña en la demo (supuesto S1):
 * la cuenta se crea a mano en el panel de Supabase.
 */
import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { z } from "zod";
import { isLocalDemo, supabaseEnvError } from "../../lib/supabase";
import { ADMIN_USERNAME, useAuth } from "./useAuth";

const credentialsSchema = z.object({
  // La app muestra "Usuario"; `resolveAuthEmail` se encarga de convertirlo en
  // email antes de llamar a Supabase Auth.
  username: z.string().trim().min(1, "Ingresá el usuario del administrador."),
  // En login no exigimos largo mínimo: la política la fija Supabase al crear la cuenta.
  password: z.string().min(1, "Ingresá la contraseña."),
});

export function LoginPage() {
  const { status, signIn } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});

  // Si ya hay sesión (por ejemplo al volver con el botón Atrás), directo a la grilla.
  if (status === "authenticated") {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setFormError(null);
    const parsed = credentialsSchema.safeParse({ username, password });
    if (!parsed.success) {
      const next: { username?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        const path = issue.path[0];
        if (path === "username" && !next.username) next.username = issue.message;
        if (path === "password" && !next.password) next.password = issue.message;
      }
      setFieldErrors(next);
      setFormError("Revisá los datos ingresados.");
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const result = await signIn(parsed.data.username, parsed.data.password);
      if (!result.ok) {
        setFormError(result.error ?? "No se pudo iniciar sesión.");
        return;
      }
      navigate("/", { replace: true });
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "No se pudo iniciar sesión. Intentá nuevamente.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login">
      <form className="login__card" onSubmit={handleSubmit} noValidate>
        <header className="login__header">
          <p className="login__eyebrow">Concesionaria Eskina</p>
          <h1 className="login__title">Panel de administración</h1>
          <p className="login__subtitle">
            Gestión de stock por ubicación física · Demo Fase 0
          </p>
        </header>

        {supabaseEnvError ? (
          <div className="alert alert--error" role="alert">
            <strong>Configuración incompleta.</strong>
            <p>{supabaseEnvError}</p>
          </div>
        ) : (
          <>
            <div className="field">
              <label className="field__label" htmlFor="username">
                Usuario
              </label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                className="field__input"
                placeholder={ADMIN_USERNAME}
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                aria-invalid={fieldErrors.username ? true : undefined}
                aria-describedby={fieldErrors.username ? "username-error" : undefined}
                disabled={submitting}
              />
              {fieldErrors.username ? (
                <p className="field__error" id="username-error">
                  {fieldErrors.username}
                </p>
              ) : null}
            </div>

            <div className="field">
              <label className="field__label" htmlFor="password">
                Contraseña
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                className="field__input"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={fieldErrors.password ? true : undefined}
                aria-describedby={fieldErrors.password ? "password-error" : undefined}
                disabled={submitting}
              />
              {fieldErrors.password ? (
                <p className="field__error" id="password-error">
                  {fieldErrors.password}
                </p>
              ) : null}
            </div>

            {formError ? (
              <div className="alert alert--error" role="alert">
                {formError}
              </div>
            ) : null}

            <button className="button button--primary" type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="spinner spinner--inline" aria-hidden="true" />
                  Ingresando…
                </>
              ) : (
                "Ingresar"
              )}
            </button>

            <p className="login__hint">
              {isLocalDemo ? (
                <>
                  Modo demo local: <code>{ADMIN_USERNAME}</code> (administrador) o <code>operario</code>
                  {" "}(solo lectura), contraseña <code>123456</code>.
                </>
              ) : (
                <>
                  Un solo panel con dos rangos: <strong>administrador</strong> edita el stock y{" "}
                  <strong>operario</strong> solo lo consulta. El rol lo decide la tabla <code>profiles</code>
                  en Supabase (ver <code>docs/README.md</code>).
                </>
              )}
            </p>
          </>
        )}
      </form>
    </main>
  );
}
