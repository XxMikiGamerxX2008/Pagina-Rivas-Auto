# Rediseño del panel de stock

Objetivo: corregir el defecto de la columna Sucursal y ordenar la jerarquía del panel
sin cambiar el stack, los datos ni el flujo de trabajo. Branch: `app-y-supabase`.
Runner: Vitest (`npm --prefix apps/admin test`) + Playwright para verificación visual.

## Specs

- **S1** — «luego de eso hacemos el rediseño»: el trabajo se hace después de la
  cobertura de tests.
- **S2** — «como te parezca mejor»: el alcance y el orden los decide quien implementa;
  no hay pedido de rediseño total ni de cambio de stack.
- **S3** — La grilla debe mostrar la sucursal en la primera carga, sin depender de
  recargar ni de filtrar.
- **S4** — El panel debe tener jerarquía visible: un título real y una sección por bloque,
  con el contador de stock en un solo lugar.
- **S5** — La interfaz se mantiene en español, incluido el paginador de AG Grid.
- **S6** — No se toca el esquema de datos, `useVehicles`, ni el autoguardado.

## Tasks

- **T1** Repintado de la columna Sucursal al llegar las sucursales. **Hecho**.
- **T2** Jerarquía: `h1` de 20px, `h2` de Filtros y Stock, contador único, ayuda de
  edición separada del estado de sincronización. **Hecho**.
- **T3** Superficies por tono: sin degradado ni sombra en el header, login plano,
  escala de radios reducida a tres valores. **Hecho**.
- **T4** Paginador de AG Grid en español. **Hecho**.
- **T5** Layout de filtros con grilla auto-ajustable: sin hueco a 1024px. **Hecho**.

## Log

- **L1** Auditoría con Playwright a 1440, 1024, 768 y 390: capturas y mediciones del DOM.
  La skill `design-taste-frontend` está instalada incompleta (sin `references/` ni
  `scripts/`), así que su inspector no se pudo usar.
- **L2** Defecto confirmado: Sucursal mostraba «—» en las 22 filas hasta recargar.
  Causa: `valueFormatter` cierra sobre `branches` y AG Grid cachea el texto por valor
  de dato, que no cambia. Se fuerza `refreshCells` cuando cambia el conjunto.
- **L3** Correcciones a la auditoría inicial, detectadas al verificar mejor:
  el contraste de los chips es 12,42:1 (no 1,72:1: la medición no componía el alfa);
  el foco por teclado sí existe (`outline solid 2px`, `:focus-visible`); Arial y Times
  eran inputs ocultos de AG Grid y nodos del `<head>`, no texto visible. Esas tres
  observaciones se retiran.
- **L4** El paginador nunca perdió el número de página: es un `<input>` y `textContent`
  no lo incluye. Solo faltaba traducirlo.
- **L5** Verificación: `typecheck`, `lint`, 43 tests y `build` en verde; medición en
  navegador con sucursales en la primera carga, `h1` a 20px, dos `h2`, tres radios,
  paginador en español y sin overflow a 1024.
- **L6** Sigue pendiente y es de contenido: Versión y Categoría están vacías en las 22
  fichas del seed, así que la grilla muestra 350px de guiones hasta que se carguen.
