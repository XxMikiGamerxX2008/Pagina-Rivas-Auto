import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Puerto 4320 para no chocar con el sitio público (4310 en la raíz del repo).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 4320,
    host: true,
    strictPort: false,
  },
  preview: {
    port: 4320,
  },
  build: {
    outDir: "dist",
    target: "es2022",
    sourcemap: false,
  },
  // La suite corre SIEMPRE en modo demo local: `lib/supabase.ts` lee
  // `import.meta.env.VITE_SUPABASE_*` al importar y, si `apps/admin/.env` existe
  // con credenciales reales, Vitest las hereda (vía `loadEnv`) y dispara red.
  // Forzar las dos variables a vacío aquí hace que `isLocalDemo` sea `true` sin
  // depender de variables externas ni de mocks frágiles.
  test: {
    env: {
      VITE_SUPABASE_URL: "",
      VITE_SUPABASE_ANON_KEY: "",
    },
  },
});
