# Notas para el desarrollador

Documento interno de cierre de la Fase 0. Registra qué se asumió, qué riesgos
quedaron abiertos, qué hay que validar con el cliente antes de seguir
construyendo y cómo saber que la demo está lista para mostrarse.

Lectura recomendada previa: [`README.md`](README.md) y
[`architecture.md`](architecture.md).

## 1. Supuestos asumidos

Estos doce puntos reemplazaron al cuestionario previo. Se implementaron tal
cual; los que generaron un problema técnico se marcaron como **RIESGO** en la
sección 2.

| # | Supuesto | Implementación real | Estado |
| --- | --- | --- | --- |
| S1 | Un solo usuario administrador, login con usuario + contraseña, sin registro, sin roles ni MFA | `features/auth/`: `signInWithPassword`, `onAuthStateChange`, sesión persistida. La app pide `admin` y `resolveAuthEmail` lo convierte en `admin@eskina.local`; contraseña temporal `123456` | Cumplido |
| S2 | Datos por sucursal, `branch_id` obligatorio, el admin ve todas, selector con opción "Todas" | Tabla `branches` (3 filas seed), FK `not null` con `on delete restrict`, selector en `Header.tsx` | Cumplido |
| S3 | Campos mínimos del vehículo con obligatorios y opcionales definidos | `supabase/migrations/001_init.sql` + `schemas/vehicle.ts` con los mismos enums y las mismas reglas | Cumplido |
| S4 | La página pública consume la misma tabla y muestra solo `available` | Implementado: `apps/web/src/js/data/vehicles.js` lee PostgREST con `anon` y `mapVehicleRow` traduce a la forma del catálogo; `003`/`004` agregan `slug`, `category`, `version`, `price` nullable e `image_url`. Sin credenciales no muestra vehículos de ejemplo | Cumplido |
| S5 | RLS: `anon` solo lee disponibles; `authenticated` lee y escribe todo; `service_role` nunca en el frontend | `002_rls.sql` con 8 políticas. El bundle solo lleva la `anon key` | Cumplido |
| S6 | AG Grid Community, edición inline con autoguardado y reversión + toast ante fallo | `VehiclesGrid.tsx` (`onCellValueChanged`) + `useVehicles.updateField` (optimista → revierte con `event.oldValue`) | Cumplido |
| S7 | Filtros nativos por columna + panel superior (sucursal, km, precio, estado, marca) en Zustand en memoria | `useFiltersStore.ts` con `applyFilters` pura + filtros por columna en `columns.ts` | Cumplido con una decisión de UX (ver riesgos) |
| S8 | Paginación client-side; migrar a server-side sobre ~1000 filas | `pagination` de AG Grid con 10/25/50/100 y una sola consulta inicial | Cumplido |
| S9 | Sin Excel en la demo; pegado masivo solo si es trivial, si no queda pendiente | No se implementó: el pegado masivo útil requiere validación por lote y reporte de errores fila por fila | Pendiente (Fase 2 y 5) |
| S10 | Dos carpetas separadas en un mismo repo, sin workspaces | `apps/web/` y `apps/admin/`, más `supabase/` y `docs/`. El sitio se reorganizó desde la raíz (no `/public-site`) | Cumplido |
| S11 | Vercel para el panel, Supabase para el backend, con variables documentadas | [`deployment.md`](deployment.md) | Cumplido |
| S12 | Seed con 2 sucursales y ~20 vehículos variados | 2 sucursales y 30 vehículos: años 2017-2025, 5.900-118.400 km, 9,85-68,9 M ARS, 11 marcas, 4 estados | Cumplido |

### Desvíos explícitos respecto del enunciado

1. **`/public-site` no existe como carpeta.** El sitio público se reorganizó en
   `apps/web/` (antes vivía en la raíz del repositorio con su `package.json`,
   sus tests Playwright, sus assets en `public/` y sus rutas relativas). Durante
   la demo se había dejado en la raíz para no alterar lo que funcionaba; en la
   reorganización se movió con `git mv`, preservando el historial y las rutas
   internas de cada app. Fue un cambio de ubicación, no de lógica.
2. **Selector de sucursal en un único lugar.** S2 lo pedía en el header y S7 en
   el panel de filtros. Primero se implementó en el header con chip de resumen
   en el panel; a pedido del dueño (2026-12) el control se movió al panel de
   filtros, junto al resto, y el header quedó solo con marca y usuario.
3. **El seed tiene 30 vehículos.** Arrancó con 22 (se habían agregado un eléctrico
   y un reservado para que todos los valores de `status` sean filtrables) y luego
   se sumaron 8 modelos populares del mercado para poblar las sugerencias de
   Modelo y Versión del formulario de alta.
4. **Se agregó `branches.is_active` y campos de contacto** (`address`, `city`,
   `province`, `phone`). No estaban en el mínimo, pero sin ellos la tabla de
   sucursales no servía para nada más que para el nombre del selector, y la baja
   lógica evita un borrado destructivo.
5. **La base local con Podman no tiene Supabase Auth**. Sirve para validar
   migraciones, seed y RLS, pero el login del panel exige el proyecto real. Se
   documenta en `supabase/local/README.md`.
6. **El panel arranca en modo demo local**. Con `VITE_*` vacías, `lib/supabase.ts`
   usa `demo/localClient.ts`: un adaptador con la misma forma que supabase-js,
   datos en `localStorage` y login `admin` / `123456`. Permite hostear y demostrar
   el panel sin backend; al completar el `.env` se usa Supabase real sin tocar el
   resto del código.

## 2. Riesgos detectados

Ordenados por impacto sobre la decisión del cliente. "Mitigación" indica qué se
hizo en la demo; "Acción" es lo que corresponde hacer después.

| # | Riesgo | Impacto | Mitigación en la demo | Acción |
| --- | --- | --- | --- | --- |
| R1 | **Sin credenciales, la página pública no puede mostrar stock.** El cliente debe entender que el catálogo depende de la base | Medio: es la expectativa central del producto | El catálogo lee el stock publicado desde Supabase; sin `.env` o sin red conserva los skeletons y muestra un error, nunca datos de ejemplo | Fase 1: aplicar migraciones, cargar fotos y datos, configurar `.env` y desplegar. El desarrollo del catálogo ya está hecho |
| R2 | **Un solo administrador, sin control de conflictos.** Si dos personas editan la misma ficha gana el último que guarda | Alto cuando haya más de un usuario | Aceptado por supuesto S1; `updated_at` ya existe en la tabla y es la base del optimistic locking | Fase 2: `update ... where id = ? and updated_at = ?` y aviso de "otra persona modificó esta ficha" |
| R3 | **Borrado físico sin papelera.** Un clic de más destruye el dato | Medio-alto | Confirmación nativa del navegador; los datos de demo son descartables | Fase 2: `deleted_at` + políticas RLS que lo contemplen |
| R4 | **Carga client-side de todo el stock.** Con miles de filas la primera consulta y el filtrado en memoria se degradan | Medio hoy, alto si el stock crece | Seed de 30 filas; índices ya creados para las consultas filtradas | Fase 3: paginación server-side con el Infinite Row Model de AG Grid |
| R5 | **Bundle de ~1,8 MB (519 KB gzip)** por registrar `AllCommunityModule` | Bajo (panel interno, red de escritorio) | Decisión consciente: elimina el riesgo de olvidar un módulo | Fase 3: módulos específicos + `manualChunks` |
| R6 | **Tema *legacy* de AG Grid**, deprecado en v33+ | Bajo, pero bloquea futuras actualizaciones de la librería | Funciona en la versión 36.3 instalada | Fase 2: migrar a la Theming API |
| R7 | **Los desplegables inline muestran los valores internos en inglés** (`available`, `gasoline`) aunque la celda se vea en español | Medio en la percepción del cliente durante la demo | Etiquetado en español en celdas y filtros con `valueFormatter`/`filterValueGetter` | Fase 1 o 2: editor propio con etiquetas, o `valueParser` + lista de etiquetas |
| R8 | **`price` es `numeric(12,2)` y viaja como número JSON.** Con importes mayores a 9.999.999.999,99 desborda; con decimales puede haber diferencias de redondeo en pantalla | Bajo en Argentina mientras los precios sigan en millones | `z.coerce.number()` tolera número y texto; el formateador oculta decimales | Validar con el cliente la moneda, la precisión y el techo real |
| R9 | **Sin tests automatizados.** Nada garantiza que un cambio futuro no rompa la validación o los filtros | Medio para el desarrollo, nulo para la demo | La lógica crítica ya está aislada en funciones puras (`applyFilters`, `parseVehicleField`, `parseVehicleRows`, `countActiveFilters`, `collectBrands`) | Fase 4: Vitest sobre esas funciones y Playwright sobre el flujo |
| R10 | **Supabase como proveedor único.** Una caída del servicio deja al panel sin datos y sin login | Bajo-medio (plan Free con pausas por inactividad) | Estados de error y botón **Recargar** | Fase 7: proyecto pago, backups automáticos y monitoreo |
| R11 | **La cuenta de administrador se crea a mano** y la contraseña no se puede recuperar desde la app | Bajo en la demo, medio en operación | Documentado paso a paso en `supabase/README.md` | Fase 6: alta de usuarios desde el panel con invitación por email |
| R12 | **La clave `anon` queda expuesta en el bundle** (inevitable en cualquier SPA) | Nulo si RLS está bien puesto; catastrófico si alguien lo relaja | RLS verificado con `set role anon`; sin secretos en el cliente | Fase 4: dejar la prueba de RLS automatizada y documentada |
| R13 | **El modelo de datos puede quedar corto.** Faltan patente, versión, fotos, vendedor, precio financiado y datos de la reserva | Alto: es lo que más se discute con un cliente real | Esquema con columnas nullable y migraciones aditivas; nada impide agregarlas | Fase 1: cerrar el diccionario de datos con el cliente antes de cargar datos reales |
| R14 | **La demo corre sobre datos inventados con marcas reales** (Toyota, VW, Ford…) y precios aproximados | Bajo, pero puede confundir en la reunión | El guion aclara al inicio que son datos de ejemplo | Usar el seed solo en el proyecto `dev` de Supabase |
| R15 | **El modo demo local guarda datos en `localStorage`**, por navegador y sin RLS real | Medio si se interpreta como persistencia compartida | Chip **Demo local** y pie aclaratorio; no hay botón de reset | Antes de mostrarlo, aclarar que es una demo individual; al conectar Supabase se usa RLS real |

## 3. Qué validar con el cliente antes de la Fase 1

Cinco decisiones bloquean el diseño de la Fase 1. Conviene resolverlas en la
misma reunión de la demo, no por correo y una semana después.

1. **Diccionario de datos definitivo.** Confirmar o corregir los campos del
   supuesto S3 y agregar los que falten (patente, versión, fotos, vendedor
   asignado, precio de contado y financiado, costo de permuta, fecha de ingreso,
   garantía). Es la decisión más cara de revertir: de ahí salen las migraciones,
   las columnas de la grilla y los campos de la ficha pública.
2. **Ciclo de vida de una unidad.** Qué significa realmente cada estado, quién
   puede cambiarlo y qué pasa cuando se vende: ¿se archiva, se borra, sigue
   visible con una etiqueta? ¿La reserva tiene nombre de cliente y fecha de
   vencimiento? ¿Hace falta un estado más ("en tránsito", "taller de
   terceros")?
3. **Alcance de la página pública en la Fase 1.** ¿El catálogo debe leer de
   Supabase en esta fase o puede esperar? ¿Qué se publica: solo disponibles,
   también reservados? ¿El precio se muestra o se reemplaza por "A consultar"?
   ¿Quién carga las fotos y dónde se guardan (Supabase Storage con un límite de
   peso, o el flujo actual de `apps/web/scripts/optimize-images.py`)?
4. **Cantidad real de usuarios y de vehículos.** Define si hace falta
   control de conflictos y roles en la Fase 2 o se puede postergar a la Fase 6,
   y si la paginación server-side es urgente o alcanza con la Fase 3.
5. **Migración de los datos actuales.** ¿Existe una planilla Excel? ¿Cuántas
   filas tiene y qué calidad de datos tiene (VIN, kilómetros, precios
   desactualizados)? ¿Quién la limpia antes de la carga inicial? De ahí sale el
   alcance real de la Fase 5.

La lista completa, con la respuesta asumida en cada caso para que el cliente
solo confirme o corrija, está en [`client-questions.md`](client-questions.md).

## 4. Checklist de "demo lista para mostrar"

Marcar todo antes de la reunión. Los primeros seis puntos son bloqueantes.

### Entorno y datos

- [ ] Modo local: `VITE_*` vacías, chip **Demo local** visible y login
      `admin` / `123456` funcionando (demo actual, sin Supabase).
- [ ] Proyecto de Supabase activo y accesible con la cuenta del equipo.
- [ ] `migrations/001_init.sql` ejecutado sin errores.
- [ ] `migrations/002_rls.sql` ejecutado: RLS figura como habilitado en
      `branches` y `vehicles` (Table Editor → RLS).
- [ ] `migrations/003_catalog_fields.sql` y `migrations/004_vehicle_images.sql`
      ejecutados: existen `slug`, `category`, `version` e `image_url`.
- [ ] `migrations/005_vehicle_photos_storage.sql` ejecutada: el bucket
      `vehicle-photos` existe en Storage y es público.
- [ ] `seed/001_seed.sql` ejecutado: la consulta de comprobación devuelve
      2 sucursales y 30 vehículos.
- [ ] Usuario administrador creado con **Auto Confirm User** y sesión de prueba
      verificada al menos una vez.
- [ ] `apps/admin/.env` completo a partir de `.env.example` (el archivo `.env`
      está en `.gitignore`: nunca se sube).

### Verificación técnica

- [ ] `npm install` en `apps/admin` sin errores de dependencias.
- [ ] `npm run typecheck` sin errores.
- [ ] `npm run lint` sin errores.
- [ ] `npm run build` compila y genera `dist/`.
- [ ] `npm run dev` sirve el panel en `http://localhost:4320`.
- [ ] Consola del navegador sin errores rojos al cargar la grilla.

### Flujo funcional (recorrer de punta a punta)

- [ ] Login con usuario `admin` y contraseña `123456` entra; contraseña incorrecta muestra un mensaje claro.
- [ ] Sin sesión, `/` redirige a `/login`.
- [ ] La grilla muestra 30 filas con la sucursal "Todas".
- [ ] El selector "Ubicación física" del panel de filtros filtra por cada una de las ubicaciones.
- [ ] Los filtros de marca, estado, kilómetros y precio funcionan y el contador
      "X de Y vehículos" se actualiza.
- [ ] **Limpiar filtros** restaura el estado inicial.
- [ ] Editar el precio de una unidad lo guarda (verificar con F5).
- [ ] Editar el estado a "Vendido" cambia el color de la celda.
- [ ] Escribir un año `1800` o un precio negativo revierte la celda y muestra el
      aviso rojo.
- [ ] Cortar la red y editar una celda: se revierte y el aviso explica que no se
      pudo conectar.
- [ ] **Nuevo vehículo** abre el formulario, permite cargar fotos y crea la ficha; queda seleccionada y visible.
- [ ] **Eliminar seleccionada** pide confirmación y borra la fila.
- [ ] **Recargar** vuelve a traer los datos del servidor.
- [ ] **Salir** cierra la sesión y vuelve al login.
- [ ] F5 con sesión activa no pide credenciales de nuevo.

### Seguridad

- [ ] Con `set role anon`, el `select` de `vehicles` solo devuelve filas
      `available`.
- [ ] Con `set role anon`, el `insert` falla con "violates row-level security".
- [ ] La cadena `service_role` no aparece en ningún archivo del repositorio
      (`grep -ri service_role apps/admin/src` no devuelve nada).
- [ ] `dist/` no contiene la clave `service_role` ni la contraseña de la base.

### Presentación

- [ ] Navegador en pantalla completa, zoom 100%, pestañas innecesarias cerradas.
- [ ] Los datos de la demo están en estado inicial (seed sin modificaciones
      previas que confundan el relato). No hay botón de reset: para volver al
      seed, borrar la clave `eskina-admin-demo:v2` de `localStorage` (DevTools →
      Application → Local Storage) o usar un perfil de navegador nuevo.
- [ ] Guion [`demo-guide.md`](demo-guide.md) repasado y plan B disponible
      (capturas o grabación) por si falla la red.
- [ ] [`client-questions.md`](client-questions.md) impreso o abierto en otra
      pestaña para cerrar la reunión pidiendo confirmaciones concretas.

## 5. Atajos útiles durante el desarrollo

```bash
bash supabase/local/setup.sh         # Postgres Podman + RLS verificada (:5433)

cd apps/admin
npm run dev                          # panel en http://localhost:4320
npm run typecheck                    # solo tipos, sin empaquetar
npm run lint                         # ESLint
npm run build && npm run preview     # build de producción y servidor local

cd ../..                             # volver a la raíz del repositorio
npm run dev:web                      # sitio público en http://localhost:4310
```

Consultas frecuentes en el SQL Editor de Supabase:

```sql
-- Stock por sucursal y estado
select b.name, v.status, count(*)
from public.vehicles v join public.branches b on b.id = v.branch_id
group by 1, 2 order by 1, 2;

-- Últimas modificaciones (para comprobar el autoguardado)
select brand, model, status, price, updated_at
from public.vehicles order by updated_at desc limit 10;

-- Volver al estado inicial del seed (solo en desarrollo)
delete from public.vehicles where id::text like '00000000-0000-4000-8000-00000000a%';
delete from public.branches  where id::text like '00000000-0000-4000-8000-00000000b1%';
```

Puntos del código donde se toca primero ante un cambio:

| Cambio pedido | Archivo |
| --- | --- |
| Agregar una columna al vehículo | `supabase/migrations/00X_*.sql`, `schemas/vehicle.ts`, `features/vehicles/columns.ts` |
| Cambiar un filtro del panel | `store/useFiltersStore.ts` (`applyFilters`) y `features/vehicles/VehiclesFilters.tsx` |
| Cambiar el comportamiento del guardado | `features/vehicles/useVehicles.ts` (`updateField`) |
| Cambiar columnas, anchos o editores | `features/vehicles/columns.ts` |
| Cambiar mensajes de error | `lib/supabase.ts` y `features/auth/useAuth.ts` |
| Cambiar colores y tipografías | `styles/global.css` (tokens al inicio) |
| Agregar una ubicación física | No aplica: son 5 valores fijos con check en la base (`branches_code_allowed`, migración `010`). Cambiarlos exige migración y decisión del cliente |

## 8. Cambios de stock del cliente (2026-12 · migración 010)

La lista completa pedida por el cliente vive en `odd/tasks/cambios-stock-dominio-estados.md`
(con sus decisiones cerradas). Resumen de la implementación:

- **Dominio (patente)**: columna nueva `vehicles.domain` con formato de patente
  argentina. Regla combinada: nunca faltan dominio y VIN a la vez
  (`vehicles_domain_or_vin_required`, `NOT VALID` para el stock viejo). El 0km
  (kilometraje = 0) puede quedar sin dominio, pero con VIN.
- **Ubicación física**: reemplaza a "Sucursales". Son 5 valores fijos con check
  en la base (`branches_code_allowed`): Agencia, Local Lavalle, Galpón,
  Agencia Litoral, Agencia Buenos Aires. La tabla sigue siendo `branches`.
- **Roles**: tabla `profiles` (`operario` | `admin`) con RLS. El alta en Auth
  crea operario; el admin se promue a mano en la base. En el panel el operario
  ve todo en solo lectura; el admin edita. En la demo hay dos usuarios:
  `admin@eskina.local` y `operario@eskina.local` (contraseña `123456`).
- **Estados y notas**: enum nuevo `unavailable` (No disponible); el panel edita
  Disponible / No disponible / Reservado / Vendido; `in_service` queda como
  histórico. Las notas son opcionales (decisión temporal a revisar).
- **Fecha ingreso y semáforo**: columna `listed_at`. El panel pinta la celda:
  blanco <30 días, naranja 30–90, rojo >90, verde vendido, amarillo fuera del
  local. La lógica vive en `features/vehicles/columns.ts`
  (`colorFechaIngreso`), no en la base.
- **Publicación**: `published` + `published_at` ("Estado" y "Fecha" del Excel).
  La web solo lee `status = 'available' AND published = true`.
- **Web**: endpoint sin `status` (el `anon` ya no puede leer esa columna);
  banner grande integrado en la sección del salón (`hero-banner.js`, primera
  foto = salón para la regla 19) y animación de carga (`load-veil.js`).

Advertencias para el futuro:

1. La ficha rápida ("draft") inserta un **VIN provisional** `PEND-…`: al usarla,
   cargar el dominio o VIN real de inmediato.
2. El semáforo usa la fecha del navegador del operario: si una máquina tiene la
   fecha mal, el color se corre. Si algún día hay que auditarlo, el dato fuente
   es `listed_at`.
3. La constraint de dominio/VIN es `NOT VALID`: el stock que ya estaba cargado
   sin dominio ni VIN sigue en la base hasta que se edite.
