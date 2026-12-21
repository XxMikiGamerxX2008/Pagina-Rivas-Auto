# Cobertura de hooks y CI

Objetivo: cubrir la lógica de los hooks del panel y hacer que las dos apps se
verifiquen solas en cada push. Branch: `app-y-supabase`.

## Specs

- **S1** — «testear que todo funcione correctamente» (pedido del compañero): cerrar los
  huecos de cobertura sin depender de un backend real.
- **S2** — El CI corre por app, porque son proyectos npm independientes: una rotura en la
  web no debe bloquear el panel ni al revés.
- **S3** — La verificación local (`npm run verify`) y la de CI tienen que correr lo mismo.

## Tasks

- **T1** Tests de `useAuth`: arranque sin sesión, credenciales inválidas, login y logout,
  más `resolveAuthEmail` y `describeAuthError`. **Hecho**.
- **T2** Tests de `useVehicles`: carga, autoguardado válido, reversión cuando la base
  rechaza, rechazo de color con números, precio vacío como `null`, alta y baja. **Hecho**.
- **T3** Tests del store de filtros y de `collectBrands`. **Hecho**.
- **T4** Workflow de GitHub Actions con un job por app. **Hecho**.
- **T5** `verify:admin` y el atajo `test:admin` en la raíz. **Hecho**.

## Log

- **L1** Para los hooks hizo falta `jsdom` + `@testing-library/react` +
  `@testing-library/dom`, instalados como devDependencies del panel.
- **L2** Los tests de hook usan `// @vitest-environment jsdom` por archivo: el resto de la
  suite sigue corriendo en `node`, que es más rápido.
- **L3** Cobertura del panel: 43 → **69 tests** en 6 archivos.
- **L4** El e2e de la web necesita `npm run build` antes del `preview` que levanta
  Playwright; el workflow lo respeta y además instala Chromium.
- **L5** Pendiente conocido: no hay test del DOM de AG Grid (requiere `ResizeObserver` y
  medición de layout) ni del camino con Supabase real. La lógica que rodea a la grilla sí
  está cubierta a través de `useVehicles`.
