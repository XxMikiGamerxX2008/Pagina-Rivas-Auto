/**
 * Ruteo de la demo: `/login` público y `/` protegido.
 * `RequireAuth` actúa como layout route de las rutas privadas.
 */
import { Navigate, Route, Routes } from "react-router-dom";
import { ToastStack } from "./components/Toast";
import { LoginPage } from "./features/auth/LoginPage";
import { RequireAuth } from "./features/auth/RequireAuth";
import { useAuth } from "./features/auth/useAuth";
import { VehiclesPage } from "./features/vehicles/VehiclesPage";

export function App() {
  // Se llama una sola vez en la raíz: instala la escucha de cambios de sesión.
  useAuth();

  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route path="/" element={<VehiclesPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <ToastStack />
    </>
  );
}

export default App;
