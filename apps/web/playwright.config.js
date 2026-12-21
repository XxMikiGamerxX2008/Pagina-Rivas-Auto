import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:4311",
    trace: "on-first-retry",
    // The 3s intro is skipped under reduced motion so tests stay fast.
    reducedMotion: "reduce",
  },
  webServer: {
    // Build en modo `e2e` (sin credenciales de Supabase): el catálogo queda
    // estático y las pruebas son deterministas, sin depender de la red.
    // `reuseExistingServer: false` evita reutilizar un preview viejo (p. ej.
    // con Supabase) que haya quedado huérfano en el puerto.
    command: "npm run build:e2e && npm run preview -- --port 4311 --strictPort",
    url: "http://localhost:4311",
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [
    { name: "mobile", use: { viewport: { width: 375, height: 812 } } },
    { name: "tablet", use: { viewport: { width: 768, height: 1024 } } },
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
  ],
});
