# Hoja de ruta — Panel de gestión de stock (Eskina)

Documento central de planificación. Parte de la demo entregada (Fase 0) y define las fases siguientes hasta la puesta en producción definitiva. Para el contexto técnico ver [README.md](README.md), [architecture.md](architecture.md) y [database.md](database.md); para la operación ver [deployment.md](deployment.md); para el uso de la demo ver [demo-guide.md](demo-guide.md); para los supuestos acordados con el cliente ver [client-questions.md](client-questions.md).

## Resumen de fases

| Fase | Objetivo | Criterio de aceptación | Estado |
| --- | --- | --- | --- |
| 0 — Demo | Validar el flujo completo de gestión de stock con el cliente | El cliente inicia sesión, ve la grilla con datos de 2 sucursales, edita celdas, filtra y los cambios persisten al recargar | ✅ Entregada |
| 1 — Ajustes post-demo | Incorporar el feedback del cliente sobre la demo | Todo el feedback relevado queda resuelto o con decisión registrada | Pendiente |
| 2 — Robustez de la grilla | Carga masiva, conflictos y borrado seguro | Cargar 50 vehículos en menos de 2 minutos sin pérdida de datos | Pendiente |
| 3 — Filtros y rendimiento | Escalar a catálogos grandes | 1000+ vehículos sin degradación perceptible | Pendiente |
| 4 — Calidad y seguridad | Pruebas automatizadas y accesibilidad | Suite verde en CI y prueba RLS documentada | Pendiente |
| 5 — Funcionalidades complementarias | Excel (import/export) y auditoría | Alcance acordado con el cliente | Pendiente |
| 6 — Multi-usuario | Roles, restricción por sucursal y MFA | Alcance acordado con el cliente | Pendiente |
| 7 — Producción definitiva | Deploy final, dominios, backups y operación | El cliente opera el sistema sin soporte | Pendiente |

## Convenciones de este documento

- Cada fase cierra con una validación explícita del cliente; ninguna fase se da por terminada con código solamente.
- Las tareas se redactan en infinitivo y se marcan `- [x]` al completarse; este archivo es la fuente de verdad del estado del proyecto y se actualiza en cada entrega.
- Las fases son mayormente secuenciales, pero Fase 4 (calidad) y Fase 5 (complementarias) pueden solaparse con Fase 3 si el cliente prioriza pruebas o Excel antes que escalado.
- Todo cambio de alcance se registra en [Cambios de alcance registrados](#cambios-de-alcance-registrados) con la fase donde se resolverá; nada se descarta en silencio.
- Los supuestos S1–S12 acordados con el cliente están detallados en [client-questions.md](client-questions.md) y se citan aquí cuando condicionan una tarea.

## Secuencia y puntos de validación

| Momento | Qué se valida con el cliente |
| --- | --- |
| Fin de Fase 0 | El flujo de grilla editable resuelve la gestión diaria de stock |
| Fin de Fase 1 | Los ajustes de producto y la web conectada coinciden con lo esperado |
| Fin de Fase 2 | La carga masiva desde su planilla real funciona sin pérdidas |
| Fin de Fase 4 | Las pruebas protegen los flujos que el cliente usa a diario |
| Fin de Fase 5 | El intercambio Excel y el historial cubren los flujos de oficina |
| Fin de Fase 6 | La matriz de roles refleja la organización real de la concesionaria |
| Fin de Fase 7 | El traspaso operativo se completa con el manual validado |

---

## FASE 0 — Demo (entregada)

**Objetivo.** Validar con el cliente el flujo completo de gestión de stock multi-sucursal sobre Supabase, con una interfaz de grilla editable que se sienta cercana a una planilla de cálculo, antes de invertir en robustez y funcionalidades complementarias.

**Tareas.**

- [x] Diseñar el esquema de datos: tablas `branches` y `vehicles`, enum de `status`, restricciones `CHECK`, índices y trigger `set_updated_at()` (`supabase/migrations/001_init.sql`).
- [x] Escribir las políticas RLS: `anon` solo lee vehículos `available` y sucursales activas; `authenticated` lee todo y escribe en ambas tablas (`supabase/migrations/002_rls.sql`).
- [x] Preparar el seed idempotente con UUID fijos y `ON CONFLICT DO NOTHING`: 2 sucursales y 30 vehículos (`supabase/seed/001_seed.sql`).
- [x] Implementar el login con Supabase Auth (usuario `admin` mapeado a `admin@eskina.local` + contraseña, un único administrador, sin registro público): `features/auth/{LoginPage,useAuth,RequireAuth}`.
- [x] Implementar el cliente Supabase con validación de variables de entorno (`supabaseEnvError`) y traducción de errores Postgres a mensajes en español (`describeSupabaseError`: 42501, 23505, 23514, 23503) en `lib/supabase.ts`.
- [x] Modelar los esquemas Zod de vehículo y sucursal con etiquetas en español, formateadores `es-AR` y validación por celda (`parseVehicleRow`, `parseVehicleField`) en `schemas/`.
- [x] Construir la grilla AG Grid Community con edición inline y autoguardado al salir de la celda (`onCellValueChanged` → `UPDATE`), revirtiendo el valor y mostrando un toast si la base rechaza el cambio.
- [x] Implementar el formulario de alta ("Nuevo vehículo") con campos ordenados, marcas predefinidas y múltiples fotos, y la eliminación física con confirmación (`window.confirm`).
- [x] Implementar el panel de filtros superior (sucursal con opción "Todas", rango de km min/max, rango de precio min/max, estado y marca) con estado en Zustand en memoria y funciones puras (`applyFilters`, `countActiveFilters`, `collectBrands`).
- [x] Combinar los filtros del panel con los filtros nativos por columna de AG Grid (texto, número, fecha).
- [x] Agregar el selector de sucursal en el header y el sistema de toasts (`components/{Header,Toast}.tsx`).
- [x] Configurar TypeScript estricto, ESLint 9 + typescript-eslint y los scripts `dev` (puerto 4320), `build`, `preview`, `lint` y `typecheck`.
- [x] Dejar el entorno local reproducible: `.env.example` con las dos variables `VITE_*`, adaptador `demo/localClient.ts` para hostear la demo sin backend (datos en `localStorage`) y seed re-ejecutable sin duplicar datos.
- [x] Crear la cuenta de administrador de demo a mano en el panel de Supabase (Authentication → Users), sin pantalla de registro en la app (supuesto S1).
- [x] Documentar la demo: README, arquitectura, base de datos, guía de demo ([demo-guide.md](demo-guide.md)), preguntas al cliente ([client-questions.md](client-questions.md)), despliegue ([deployment.md](deployment.md)) y esta hoja de ruta.

**Criterio de aceptación.** El cliente puede iniciar sesión con la cuenta creada en el panel de Supabase, ver la grilla con los 30 vehículos de las 2 sucursales seed, editar cualquier celda editable con autoguardado, filtrar por sucursal / km / precio / estado / marca, y comprobar que los cambios persisten al recargar la página. Build (`tsc --noEmit && vite build`) y lint en verde.

**Dependencias.** Proyecto Supabase creado, con las dos migraciones y el seed aplicados, y la cuenta de administrador creada a mano en Authentication → Users. Variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en `apps/admin/.env` (ver `.env.example`).

**Riesgos.** Al ser una demo, los desvíos listados en [Cambios de alcance registrados](#cambios-de-alcance-registrados) son esperables y están acotados; ninguno bloquea la validación con el cliente.

---

## FASE 1 — Ajustes post-demo

**Objetivo.** Recoger el feedback del cliente sobre la demo y resolver los ajustes de producto y de experiencia pendientes, incluida la conexión del sitio público con Supabase.

**Tareas.**

- [ ] Realizar la sesión de demostración con el cliente y registrar el feedback ítem por ítem.
- [x] Conectar la página pública a Supabase: `apps/web/src/js/data/vehicles.js` lee `vehicles` con `status = 'available'` por PostgREST con la clave `anon`. La base es la única fuente: sin credenciales no se muestran vehículos de ejemplo.
- [x] Resolver el desacople de datos del sitio público: migraciones `003` (`slug`, `category`, `version`, `price` nullable) y `004` (`image_url` + backfill). La web prefiere `image_url` https del panel, si no usa `/img/ig/stock/<slug>-1200.webp`, si no cae a arte SVG.
- [x] Ubicación del sitio público resuelta: pasó de la raíz a `apps/web/` (y el panel de `admin-app/` a `apps/admin/`), sin workspaces. Cada app conserva sus rutas internas y el root solo orquesta scripts. El supuesto S10 preveía `/public-site`, pero se priorizó el esquema `apps/*` por simetría con el panel.
- [ ] Reemplazar el selector inline de estado por un editor con etiquetas en español (hoy el desplegable muestra los valores crudos en inglés aunque la celda se vea traducida).
- [ ] Sustituir el `window.confirm` de borrado por un diálogo propio consistente con el tema del panel, y definir junto con el cliente si la baja pasa a ser lógica (ver Fase 2).
- [ ] Persistir los filtros entre recargas (mínimo viable: `sessionStorage`; decidir en Fase 3 si se guardan favoritos por usuario).
- [x] Incorporar versión, categoría, slug de foto y foto por URL (`image_url`): migraciones `003`/`004`, Zod, columnas de la grilla y seed demo. Queda para Fase 2 si el cliente lo pide: patente/dominio, precio de contado y financiado.
- [ ] Corregir los ítems menores de UI/UX que surjan de la demo (densidad de la grilla, orden de columnas, textos, mensajes de error).

**Criterio de aceptación.** Cada ítem de feedback del cliente está resuelto en código o tiene una decisión registrada en [client-questions.md](client-questions.md) con su fase asignada. El sitio público muestra stock real desde Supabase (o queda formalmente postergado con acuerdo del cliente).

**Dependencias.** Sesión de demo realizada (Fase 0). Para la conexión del sitio público: decisión sobre columnas de fotos/ficha técnica, porque condiciona la migración.

**Riesgos.** El cambio del sitio público es el más grande de la fase: toca el render del catálogo, la ficha de vehículo, las imágenes (el pipeline `apps/web/scripts/optimize-images.py` y `credits.json`) y los tests existentes. Mitigación: tratarlo como un subproyecto con su propia rama y validación, sin mezclarlo con los ajustes menores del panel.

---

## FASE 2 — Robustez de la grilla

**Objetivo.** Que la grilla soporte el trabajo real de carga y edición: pegado masivo desde Excel, guardado por lote, detección de conflictos y borrado reversible.

**Tareas.**

- [ ] Habilitar el portapapeles de AG Grid (pegado masivo de rangos copiados desde Excel), con validación celda por celda vía `parseVehicleField` antes de tocar la base y reporte de filas rechazadas con el motivo en español.
- [ ] Implementar el guardado por lote ("Guardar cambios" con N `UPDATE` pendientes) como alternativa al autoguardado celda por celda, con opción de configurar el modo por preferencia del cliente.
- [ ] Implementar optimistic locking: comparar `updated_at` del cliente contra el de la base antes de cada `UPDATE` y, si difiere, recargar la fila y avisar al operador que otro cambio ganó (preparación para multi-usuario, Fase 6).
- [ ] Migrar la eliminación física a soft delete (columna `deleted_at` o estado propio), con filtro por defecto que oculte las bajas y vista para restaurarlas; ajustar las políticas RLS para que `anon` nunca vea filas borradas.
- [ ] Reemplazar el diálogo de borrado por uno propio (si no se hizo en Fase 1) con resumen de la ficha afectada.
- [ ] Migrar el tema de la grilla del modo legacy (`theme="legacy"` + `ag-theme-quartz-dark`, deprecado en AG Grid 36) a la Theming API, manteniendo la apariencia oscura actual con las variables `--ag-*`.
- [ ] Reducir el bundle: reemplazar `AllCommunityModule` (~1,8 MB, 519 KB gzip) por el registro de módulos específicos (grid, filtros de texto/número/fecha, edición, orden) y agregar code splitting por ruta con `React.lazy` para login y grilla.
- [ ] Mostrar un indicador global de cambios sin guardar y bloquear la navegación con cambios pendientes.

**Criterio de aceptación.** Cargar 50 vehículos nuevos en menos de 2 minutos (pegado masivo desde una planilla Excel real del cliente, con validación y guardado por lote). Ninguna edición se pierde en silencio: todo fallo de guardado revierte la celda y muestra el motivo. Un `UPDATE` concurrente se detecta y no pisa datos.

**Dependencias.** Fase 1 (etiquetas en español de los editores y diálogo de borrado, para no rehacer trabajo). El soft delete depende de una migración y de actualizar las políticas RLS.

**Riesgos.** El pegado masivo exige decidir el mapeo de columnas (encabezados en español de la planilla del cliente → campos de la tabla) y el tratamiento de sucursales/marcas desconocidas; acordar el formato de la planilla antes de desarrollar. La migración a la Theming API puede alterar métricas de filas y celdas: verificar visualmente antes de mezclarla con cambios funcionales.

---

## FASE 3 — Filtros y rendimiento

**Objetivo.** Mantener la experiencia fluida cuando el catálogo crezca, pasando de "todo en memoria" a datos paginados en el servidor.

**Tareas.**

- [ ] Implementar el modelo de filas server-side de AG Grid (o paginación manual con `range` de PostgREST): la demo carga todos los vehículos de una vez (supuesto S8), aceptable hasta ~1000 filas.
- [ ] Traducir los filtros del panel (sucursal, km min/max, precio min/max, estado, marca) y los filtros por columna a condiciones de consulta (`eq`, `gte`, `lte`, `ilike`) en lugar de `applyFilters` en memoria; mantener las funciones puras como fallback y para los tests.
- [ ] Agregar búsqueda full-text por marca/modelo/notas (columna calculada con índice GIN en Postgres o `ilike` sobre campos seleccionados, según volumen).
- [ ] Implementar filtros favoritos guardados por usuario (tabla `saved_filters` con RLS por `auth.uid()`), con aplicación en un clic y nombre editable.
- [ ] Decidir la persistencia definitiva de filtros: favoritos en base + último filtro activo en `localStorage`, superando el estado en memoria de la demo.
- [ ] Medir y registrar el rendimiento real: tiempo de primera carga, tamaño de respuesta y latencia de `UPDATE` con 1000+ filas sintéticas.
- [ ] Revisar índices de la tabla `vehicles` contra las consultas reales de la grilla paginada (los índices de Fase 0 cubren `branch_id`, `status`, `(branch_id, status)`, `lower(brand)`, `price`, `mileage` y `created_at desc`).

**Criterio de aceptación.** Con 1000+ vehículos en la base, la grilla abre, filtra, ordena y pagina sin degradación perceptible (objetivo orientativo: primera pantalla en menos de 2 s sobre conexión normal y cada cambio de página en menos de 500 ms), verificado con datos sintéticos.

**Dependencias.** Fase 2 (el guardado por lote y el optimistic locking deben convivir con el modelo server-side). Medición previa del volumen real esperado del cliente: si el catálogo no superará las ~1000 filas, esta fase puede simplificarse.

**Riesgos.** El modelo server-side de AG Grid pertenece a la versión Enterprise; en Community hay que implementar paginación manual con `rowCount` y `onPaginationChanged`, o evaluar el costo de la licencia. Los filtros en servidor cambian la semántica de `collectBrands` (la lista de marcas ya no puede derivarse de las filas cargadas): obtenerla con una consulta agregada aparte.

---

## FASE 4 — Calidad y seguridad

**Objetivo.** Incorporar pruebas automatizadas y accesibilidad para que los cambios futuros no rompan lo validado, y dejar verificada la seguridad de la base.

**Tareas.**

- [ ] Configurar Vitest en `apps/admin` y escribir pruebas unitarias de las funciones puras ya aisladas: `applyFilters`, `countActiveFilters`, `collectBrands` (store de filtros) y `parseVehicleField`, `parseVehicleRow` (esquemas Zod, casos válidos, bordes y mensajes de error en español).
- [ ] Probar `describeSupabaseError` con errores sintéticos de cada código Postgres traducido (42501, 23505, 23514, 23503) y con errores de red y de token expirado.
- [ ] Escribir pruebas E2E con Playwright del flujo principal: login → carga de la grilla → edición de una celda con autoguardado → filtro por sucursal y por precio → alta de fila nueva → eliminación, contra el proyecto Supabase de desarrollo con el seed aplicado.
- [ ] Documentar y automatizar la prueba de seguridad RLS: con la clave `anon` y sin sesión, verificar que `SELECT` de `vehicles` devuelve solo `status = 'available'`, que `SELECT` de `branches` devuelve solo sucursales activas y que `INSERT` / `UPDATE` / `DELETE` fallan con 42501.
- [ ] Revisar la accesibilidad básica del panel: foco visible en login y grilla, navegación por teclado de los filtros, `aria-label` en controles sin texto, contraste AA del tema oscuro y announcements de los toasts (`role="status"` / `aria-live`).
- [ ] Integrar `lint`, `typecheck` y las suites de pruebas en un pipeline de CI (GitHub Actions u otro) que bloquee el merge con fallos.
- [ ] Establecer la convención de cobertura mínima para las funciones puras de esquemas y filtros.

**Criterio de aceptación.** La suite completa (unitarias + E2E + lint + typecheck) corre en verde en CI. La prueba RLS está documentada con los comandos exactos y su resultado esperado, y se ejecuta al menos una vez contra el proyecto de desarrollo. Los fallos de accesibilidad críticos (bloqueo de teclado, contraste ilegible) están corregidos.

**Dependencias.** Proyecto Supabase de desarrollo estable y seed reproducible (ya es idempotente). Playwright requiere credenciales de una cuenta de prueba creada en el proyecto dev, nunca las del administrador real.

**Riesgos.** Las pruebas E2E contra Supabase en la nube son sensibles a la red y a la cuota del plan gratuito: aislar los datos de prueba (prefijos identificables en marca/modelo) y limpiarlos tras cada corrida para no contaminar la base compartida con la demo.

---

## FASE 5 — Funcionalidades complementarias

**Objetivo.** Cubrir los flujos de oficina que la demo dejó fuera: intercambio con Excel y trazabilidad de los cambios.

**Tareas.**

- [ ] Implementar la exportación a CSV y Excel de la vista actual de la grilla (columnas visibles, filtros aplicados, encabezados y formatos en español; precios y km con formato `es-AR`), con una biblioteca como SheetJS o ExcelJS cargada de forma diferida.
- [ ] Implementar la importación desde la planilla Excel existente del cliente: mapeo de columnas configurable, validación previa con `parseVehicleRow`, vista de previsualización con errores fila por fila y confirmación explícita antes de escribir.
- [ ] Definir el tratamiento de duplicados en la importación (por VIN cuando existe, por marca+modelo+año como aproximación) con el cliente.
- [ ] Implementar el historial de cambios (auditoría): tabla `vehicle_history` alimentada por trigger en la base (quién, cuándo, campo, valor anterior y nuevo) o captura desde el cliente en cada `UPDATE`.
- [ ] Agregar una vista de historial por ficha en el panel, con filtros por fecha y campo.
- [ ] Acordar con el cliente el período de retención del historial y quién puede consultarlo.

**Criterio de aceptación.** Alcance acordado con el cliente: el formato de exportación abre sin ajustes en el Excel que usa la concesionaria; una importación de prueba con la planilla real carga los vehículos sin duplicados ni pérdidas; cada cambio hecho desde el panel queda registrado en el historial con autoría y fecha.

**Dependencias.** Fase 2 (el pegado masivo y el guardado por lote comparten el mapeo de columnas y la validación con la importación Excel). La auditoría por trigger requiere una migración nueva y no tocar las políticas RLS existentes de forma regresiva.

**Riesgos.** La importación desde Excel es la fuente clásica de datos sucios (fechas como texto, precios con separadores distintos, VIN incompletos): la validación Zod debe rechazar con mensajes claros por fila y nunca escribir parcialmente sin confirmación. El trigger de auditoría agrega latencia a cada `UPDATE`: medir antes de habilitarlo en producción.

---

## FASE 6 — Multi-usuario

**Objetivo.** Pasar del administrador único (supuesto S1) a un equipo con roles y permisos por sucursal.

**Tareas.**

- [ ] Definir con el cliente la matriz de roles: vendedor, gerente y administrador, con los permisos concretos de lectura y escritura por entidad y por campo.
- [ ] Crear la tabla `profiles` vinculada a `auth.users` con columnas `role` y `branch_id` (nulo para roles globales), con trigger de alta al crearse el usuario.
- [ ] Reescribir las políticas RLS: los vendedores ven y editan solo los vehículos de su sucursal; los gerentes leen todas y editan según matriz; el administrador mantiene el acceso total. Verificar con pruebas RLS por rol (extender las de Fase 4).
- [ ] Restringir campos sensibles por rol (p. ej. solo gerente o administrador modifican `price` o eliminan fichas) con políticas de columna o validación en la capa de aplicación documentada.
- [ ] Agregar la gestión de usuarios al panel (solo administrador): alta, baja, cambio de rol y sucursal; sin registro público, consistente con S1.
- [ ] Habilitar MFA opcional para las cuentas con permisos de escritura (TOTP vía Supabase Auth), con exigencia configurable por rol.
- [ ] Adaptar el optimistic locking de Fase 2 a la edición concurrente real entre usuarios y definir el mensaje de conflicto por operador.
- [ ] Registrar la autoría en el historial de cambios de Fase 5 por usuario y no solo por sesión.

**Criterio de aceptación.** Alcance acordado con el cliente: dos usuarios con roles distintos ven exactamente lo que la matriz define (verificado por pruebas RLS documentadas), la edición concurrente no pierde datos y el MFA funciona para las cuentas que lo exigen.

**Dependencias.** Fase 4 (las pruebas RLS por rol se construyen sobre el arnés de seguridad existente) y Fase 5 (la auditoría necesita autoría real para tener valor). La matriz de roles debe estar firmada por el cliente antes de escribir políticas.

**Riesgos.** Las políticas RLS por rol son el punto más delicado del proyecto: un error expone datos entre sucursales o bloquea al equipo. Mitigación: escribir las políticas junto con sus pruebas de aceptación, desplegarlas primero en el proyecto dev y ejecutar el checklist completo de seguridad antes de tocar producción. El plan gratuito de Supabase limita usuarios y MFA: verificar el plan necesario.

---

## FASE 7 — Producción definitiva

**Objetivo.** Dejar el sistema operando en producción de forma autónoma por el cliente, con dominios propios, respaldos y monitoreo.

**Tareas.**

- [ ] Crear el proyecto Supabase de producción (separado del de desarrollo) en el plan adecuado al volumen y aplicar las migraciones en orden (`001_init.sql`, `002_rls.sql` y las acumuladas hasta esa fecha) según el procedimiento de [deployment.md](deployment.md).
- [ ] Cargar los datos reales iniciales acordados con el cliente (no el seed de demostración) mediante una importación validada, con respaldo previo si existe información migrada desde su planilla actual.
- [ ] Desplegar `apps/admin` en Vercel como proyecto Production con sus variables de entorno productivas y verificar el build (`tsc --noEmit && vite build`).
- [ ] Configurar los dominios definitivos: `admin.tu-dominio.com` para el panel y el dominio principal para el sitio público, con sus Redirect URLs en Supabase (Authentication → URL Configuration).
- [ ] Desplegar el sitio público conectado a Supabase de producción (depende de Fase 1) en su propio proyecto de Vercel con Root Directory `.`.
- [ ] Configurar backups y recuperación: respaldos automáticos del plan Supabase, verificación de restauración en un proyecto de prueba y política de exportaciones periódicas (aprovechar la exportación de Fase 5).
- [ ] Configurar monitoreo y alertas: logs de errores de Vercel, métricas y logs de Supabase (Auth, Postgres, API) y un canal de aviso al responsable del cliente.
- [ ] Reemplazar la contraseña temporal `123456` por una robusta, crear la cuenta de administrador definitiva y MFA (si Fase 6 está activa), y desactivar las cuentas de prueba.
- [ ] Redactar el manual de operación para el cliente: alta/baja/edición de fichas, manejo de conflictos, importación/exportación, creación de usuarios y procedimiento ante caídas.
- [ ] Realizar una sesión de traspaso con el cliente sobre el manual y dejar asentado el soporte posterior (garantía, canal y plazos).

**Criterio de aceptación.** El cliente opera el sistema sin soporte: inicia sesión en el dominio definitivo, gestiona el stock real de sus sucursales, publica el sitio público con esos datos, conoce el procedimiento de respaldo y restauración, y dispone del manual de operación validado en la sesión de traspaso.

**Dependencias.** Todas las fases anteriores, en especial Fase 1 (sitio público conectado) y Fase 4 (pruebas que protegen el despliegue). Definición del dominio y del titular de las cuentas de Vercel y Supabase (deben quedar a nombre del cliente).

**Riesgos.** La migración de datos reales es la operación de mayor riesgo del proyecto: ejecutarla con respaldo verificado, en una ventana acordada y con checklist de smoke tests posterior (ver [deployment.md](deployment.md)). La dependencia de planes gratuitos (Vercel/Supabase) puede imponer límites de ancho de banda y conexiones: dimensionar el plan antes del lanzamiento.

---

## Cambios de alcance registrados

Desvíos y limitaciones reales de la demo entregada (Fase 0). Ninguno es un defecto oculto: se listan con la fase en la que se resolverán.

| # | Desvío o limitación | Detalle | Se resuelve en |
| --- | --- | --- | --- |
| 1 | Sitio público con datos estáticos | Resuelto: la web se alimenta solo del stock publicado (`status = 'available'`) desde Supabase con la `anon`. Sin datos conserva los skeletons y muestra un error; no hay vehículos de ejemplo. Migraciones `003`/`004` + `image_url`. | Resuelto |
| 2 | Ubicación del sitio público | S10 preveía `/public-site`; se resolvió con `apps/web/` y `apps/admin/` (sin workspaces). El movimiento fue solo de rutas: se preservó el historial con `git mv` y las rutas internas de cada app. | Resuelto |
| 3 | Selectores inline en inglés | El desplegable de estado muestra los valores crudos (`available`, `reserved`…) aunque la celda se renderiza en español. | Fase 1 (editor con etiquetas, Fase 2 si se combina con la Theming API) |
| 4 | Borrado físico con `window.confirm` | La eliminación es definitiva y confirma con el diálogo nativo del navegador. | Soft delete y diálogo propio en Fase 2 |
| 5 | Sin optimistic locking | No se compara `updated_at` antes de escribir; con un solo usuario (S1) el riesgo es bajo, pero debe resolverse antes del multi-usuario. | Fase 2 |
| 6 | Tema legacy de AG Grid | La grilla usa `theme="legacy"` con `ag-theme-quartz-dark`, deprecado en AG Grid 36. | Fase 2 (Theming API) |
| 7 | Bundle sin optimizar | Se registra `AllCommunityModule`: ~1,8 MB (519 KB gzip), sin code splitting. | Fase 2 |
| 8 | Filtros en memoria | El estado de filtros vive en Zustand sin persistencia: se pierde al recargar (decidido así en la demo, S7). | Fase 1 (persistencia simple) y Fase 3 (favoritos guardados) |
| 9 | Paginación client-side | Se cargan todos los vehículos de una vez (S8); adecuado hasta ~1000 filas. | Fase 3 |
| 10 | Sin búsqueda full-text | La búsqueda se limita a los filtros por columna y del panel. | Fase 3 |
| 11 | Sin tests automatizados | Resuelto parcialmente: web 68 unitarios + 168 e2e; panel 69+ tests (auth, stock, filtros, cliente local, columnas, schema). Falta E2E del panel contra Supabase y prueba RLS automatizada. | Fase 4 |
| 12 | Import/export Excel ausente | Fuera de la demo por acuerdo (S9); el pegado masivo de AG Grid tampoco está habilitado. | Pegado masivo en Fase 2; Excel en Fase 5 |
| 13 | Alta de fila con valores por defecto | Resuelto: el alta usa un formulario con campos ordenados, marcas predefinidas y varias fotos; la fila ya no nace con datos de relleno. | Resuelto |
| 14 | Un único administrador | Sin roles, sin restricción por sucursal por usuario y sin MFA (S1: la cuenta se crea a mano en el panel de Supabase y no hay pantalla de registro). | Fase 6 |

---

*Última actualización: noviembre de 2026, sobre la demo Fase 0 (react 19.3.1, react-router-dom 7.18.6, @supabase/supabase-js 2.119.2, ag-grid-community/react 36.3.0, zustand 5.1.0, zod 4.6.7, vite 7.3.8, typescript 5.9.3).*
