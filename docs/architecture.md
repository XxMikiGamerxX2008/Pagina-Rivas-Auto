# Arquitectura de la demo

Documento técnico de referencia. Explica **qué** se construyó, **cómo** se
conectan las piezas y **por qué** se tomaron las decisiones principales.
Para el modelo de datos ver [`database.md`](database.md); para lo que viene
después, [`roadmap.md`](roadmap.md).

## Panorama general

Dos frontends independientes. La separación es deliberada: la página pública es
un sitio estático que no debe romperse ni volver más lento por el panel, y el
panel es una aplicación con sesión que nunca debe exponerse a un visitante.

**Hoy el panel corre en modo demo local**: sin variables `VITE_*`, `lib/supabase.ts`
usa `demo/localClient.ts`, un adaptador con la misma forma que supabase-js que
guarda `branches`, `vehicles` y la sesión en `localStorage`. Al completar el
`.env`, el mismo código pasa a usar Supabase (Auth + PostgREST + RLS) sin cambios
en los componentes.

```mermaid
flowchart LR
    subgraph Cliente["Navegador"]
        Public["Página pública<br/>(apps/web, Vite vanilla JS)<br/>catálogo, fichas, WhatsApp"]
        Admin["apps/admin<br/>React 19 + Vite 7 + TS<br/>AG Grid + Zustand + Zod"]
    end

    subgraph Supabase["Supabase (proyecto único)"]
        Auth["Auth<br/>usuario admin + contraseña"]
        PostgREST["PostgREST<br/>API REST automática"]
        RLS{{"RLS<br/>políticas por rol"}}
        DB[("PostgreSQL<br/>branches · vehicles")]
    end

    Vercel["Vercel<br/>deploy del panel (más adelante)"]
    Static["Hosting estático<br/>deploy del sitio"]
    LocalDemo[("localStorage<br/>demo local, sin backend")]

    Admin -.->|"modo actual"| LocalDemo
    Public -->|"anon key<br/>solo status = available"| PostgREST
    Admin -->|"login / sesión JWT"| Auth
    Admin -->|"anon key + JWT<br/>lectura total y escritura"| PostgREST
    PostgREST --> RLS --> DB
    Auth --> RLS

    Admin -.-> Vercel
    Public -.-> Static
```

| Componente | Ubicación | Rol |
| --- | --- | --- |
| Página pública | `apps/web/` (`index.html`, `src/js/*`) | Catálogo visible para el cliente final |
| `apps/admin/` | `/apps/admin` | Alta, edición, filtrado y baja del stock |
| `supabase/` | `/supabase` | Esquema, políticas y datos, versionados en SQL |
| `docs/` | `/docs` | Documentación del proyecto |

> **Supuesto S10, resuelto.** El acuerdo pedía `/apps/admin` y `/public-site`
> como carpetas hermanas. Durante la demo el sitio se dejó en la raíz para no
> tocar nada que funcionara; en la reorganización actual pasó a `apps/web/` y el
> panel a `apps/admin/`. Quedó resuelto sin workspaces: cada app conserva su
> `package.json`, sus rutas internas y sus tests. La raíz solo orquesta scripts.

## Integración con la página pública

El sitio público lee el stock publicado desde la misma tabla que edita el panel.
La integración **no** requirió migrar a React: `src/js/main.js` ya exponía
`getVehicles` como único punto de inyección y `initCatalog` lo acepta como
dependencia.

- `src/js/data/vehicles.js` consulta PostgREST con la clave `anon` y traduce cada
  fila a la forma que consume el catálogo. La RLS limita la lectura a
  `status = 'available'`.
- `price` no se expone: la migración `006` revoca el `SELECT` de la columna a
  `anon`; la web muestra "Consultar precio" y el panel autenticado es el único
  que ve la cifra. La ficha arma la galería con `image_url` + `photos`.
- La base es la **única** fuente: el HTML arranca con los skeletons del catálogo
  y sin autos en la cabecera. Si la lectura falla, se muestra un error; nunca se
  pintan vehículos de ejemplo ni cut-outs estáticos.
- Una respuesta válida **sin** stock muestra el estado vacío real. La cabecera
  muestra los **dos últimos agregados** (`intro.setVehicles` →
  `buildIntroVehicles`) con su foto real.

La migración `003_catalog_fields.sql` cerró la diferencia entre los modelos:
`slug` (deriva la foto y su crédito en `credits.json`), `category` (chips de
filtro), `version` y `price` nullable, que representa "consultar precio".
La `004_vehicle_images.sql` agregó `image_url` (URL https cargada desde el
panel): la web la prefiere, si no usa el slug local, si no cae a arte SVG.

El panel permite cargar la foto desde el gestor de archivos de la PC: la celda
"Foto" abre el selector del sistema y sube el archivo al bucket **`vehicle-photos`**
(Supabase Storage, migración `005`), guardando la URL pública en `image_url`. Antes
de subir, la imagen se convierte a **WebP en el navegador** (máx. 1600 px, calidad
0.82) para reducir peso; el formulario de alta hace lo mismo con cada foto de la
galería. La lectura del bucket es pública y la escritura está limitada al
administrador con sesión. El `slug` local sigue disponible como camino sin backend
externo (fotos WebP propias servidas por el sitio, con su entrada en `credits.json`).

## Flujo de datos

### 1. Inicio de sesión

En modo demo local, `S` es el adaptador `localClient`: valida `admin` / `123456`
y guarda una sesión de mentira en `localStorage`. El resto del flujo es idéntico.

```mermaid
sequenceDiagram
    participant U as Administrador
    participant L as LoginPage
    participant A as useAuth / useAuthStore
    participant S as Supabase Auth

    U->>L: escribe usuario (admin) y contraseña
    L->>L: validación local con Zod (campos vacíos)
    L->>A: signIn(username, password)
    A->>A: resolveAuthEmail("admin") → admin@eskina.local
    A->>S: signInWithPassword()
    alt credenciales válidas
        S-->>A: sesión (access_token + refresh_token)
        A->>A: useAuthStore.setSession(sesión) → status "authenticated"
        A-->>L: { ok: true }
        L->>U: navigate("/") → RequireAuth deja pasar
    else credenciales inválidas / red caída
        S-->>A: error
        A-->>L: { ok: false, error }
        L->>U: mensaje en español bajo el formulario (role="alert")
    end
    Note over A,S: la suscripción onAuthStateChange se instala una sola vez<br/>y mantiene el estado ante refresh, expiración y logout
```

Detalles de implementación:

- `startAuthListener()` usa un guardia de módulo: la suscripción a
  `onAuthStateChange` se instala una vez por carga de página y no se desuscribe,
  así ningún desmontaje de componente deja al panel "sordo" a los cambios de
  sesión.
- La sesión se persiste (`persistSession: true`), de modo que F5 no obliga a
  volver a iniciar sesión. Mientras `getSession()` resuelve, `status` vale
  `"loading"` y `RequireAuth` muestra un spinner: no hay parpadeo de login.
- Los errores se traducen a lenguaje humano en `describeAuthError`
  (credenciales inválidas, email no confirmado, límite de intentos, red caída).

### 2. Carga de la grilla

```mermaid
sequenceDiagram
    participant P as VehiclesPage
    participant H as useVehicles
    participant Z as useFiltersStore
    participant S as Supabase (PostgREST)
    participant G as VehiclesGrid (AG Grid)

    P->>H: mount → load()
    H->>S: select * from branches where is_active order by name
    S-->>H: filas crudas
    H->>H: parseBranchRow() por fila (Zod)
    H->>S: select * from vehicles order by created_at desc
    S-->>H: filas crudas
    H->>H: parseVehicleRows() (Zod) → descarta tipado inseguro
    H-->>P: branches, vehicles, loading=false
    P->>Z: filtros activos (Zustand)
    P->>P: applyFilters(vehicles, filtros) ← función pura
    P-->>G: rows = resultado filtrado
    G->>G: filtros por columna + orden + paginación client-side
```

Un `requestToken` (contador de peticiones) descarta respuestas viejas si el
usuario recarga dos veces seguidas: nunca se pinta un resultado desactualizado.

### 3. Edición de una celda y autoguardado

```mermaid
sequenceDiagram
    participant U as Administrador
    participant G as AG Grid
    participant P as VehiclesPage
    participant H as useVehicles
    participant V as Zod (parseVehicleField)
    participant S as Supabase

    U->>G: doble clic en la celda y escribe un valor nuevo
    G->>G: cierra el editor y dispara onCellValueChanged(newValue, oldValue)
    G->>P: onUpdateField(id, campo, newValue, oldValue)
    P->>H: updateField(...)
    H->>V: parseVehicleField(campo, newValue)
    alt valor inválido (año 1800, precio -5, texto vacío en marca)
        V-->>H: { ok: false, error }
        H-->>G: toast rojo + refreshCells(force) → la celda vuelve a oldValue
    else valor válido
        V-->>H: { ok: true, value } normalizado (texto recortado, "" → null)
        H->>H: actualización optimista del estado (nueva fila, objetos inmutables)
        H->>S: update vehicles set campo = value where id = ...
        alt la base acepta
            S-->>H: fila completa con updated_at nuevo
            H->>H: reemplaza la fila por la verdad del servidor
            H-->>U: guardado silencioso (indicador "Guardando cambios…")
        else la base rechaza (RLS, check, unicidad de VIN, red)
            S-->>H: error
            H->>H: revierte el campo a oldValue (parseado con la misma regla)
            H-->>U: toast rojo con el motivo traducido + celda restaurada
        end
    end
```

Dos decisiones técnicas importantes:

- **AG Grid muta `event.data` antes de avisar.** Por eso el valor anterior se
  toma de `event.oldValue` y no del estado de React, que para entonces ya está
  "sucio". Ignorar este detalle produce el bug clásico de reversión que no
  revierte nada.
- **Objetos inmutables + `getRowId`.** Cada actualización genera un objeto nuevo
  y la grilla usa `getRowId={(p) => p.data.id}`, de modo que AG Grid aplica una
  transacción inmutable: conserva orden, filtros, selección y scroll en lugar de
  redibujar todo.

### 4. Alta y baja

- **Nuevo vehículo**: formulario modal con los campos ordenados por importancia
  (sucursal, marca predefinida, modelo con sugerencias precargadas más opción
  "Otro", año 1970..actual, km, precio, categoría, estado, datos técnicos, fotos
  y notas; sin campo de versión). Inserta la fila completa y sube las fotos al
  bucket `vehicle-photos` (o data URLs en la demo local). La primera foto es la
  portada y el resto completa la galería pública. En la grilla, el modelo también
  es un select por marca (precargados + stock); los modelos nuevos entran por el
  formulario.
- **Eliminar**: borrado físico con confirmación nativa del navegador. El soft
  delete (`deleted_at`) llega en la Fase 2.

## Justificación de AG Grid Community

| Necesidad de la demo | Qué resuelve AG Grid Community |
| --- | --- |
| Editar stock como en una planilla | Edición inline por celda con editores provistos (texto, número, desplegable, área de texto) y eventos de commit |
| Guardar al salir de la celda | `onCellValueChanged` entrega valor nuevo y anterior: es exactamente el contrato del autoguardado con reversión |
| Filtrar por cualquier columna | Filtros nativos de texto, número y fecha sin escribir componentes |
| Miles de filas en el futuro | Virtualización de filas y columnas; el mismo componente migra a paginación server-side sin reescribir la UI |
| Ordenar, paginar, redimensionar, ocultar columnas | Viene incluido; con una tabla propia serían semanas de trabajo |
| Costo | Community es MIT y gratuita. Enterprise (row grouping, agregados, exportación Excel nativa) solo se evalúa si el cliente la pide |

**Alternativas descartadas.** TanStack Table es más liviana pero exige
implementar a mano edición, filtros y paginación: más código propio, más bugs,
más tiempo de demo. Las tablas de MUI/Chakra no cubren la edición inline
avanzada. AG Grid concentra en una sola dependencia exactamente lo que este
producto necesita.

**Costo aceptado.** Registrar `AllCommunityModule` deja un bundle de ~1,8 MB
(519 KB gzip). Para un panel interno es irrelevante y elimina el riesgo de
olvidar un módulo; la optimización (módulos específicos + `manualChunks`) está
prevista en la Fase 3. La grilla usa además el tema *legacy* (`theme="legacy"` +
`ag-theme-quartz-dark`), que sigue soportado en la versión 36 pero está
deprecado: migrar a la Theming API es tarea de Fase 2.

## Estrategia de filtros

Tres capas, cada una en el lugar donde rinde más:

```mermaid
flowchart TD
    A[("Supabase<br/>22 vehículos de la demo")] -->|"select * (una sola consulta,<br/>paginación client-side S8)"| B["Estado React<br/>useVehicles"]
    B --> C{"Capa 1 · Panel de filtros<br/>applyFilters() pura<br/>sucursal, km, precio, estado, marca"}
    C --> D{"Capa 2 · Filtros por columna<br/>nativos de AG Grid"}
    D --> E{"Capa 3 · Orden y paginación<br/>de AG Grid"}
    E --> F["Filas visibles en pantalla"]
    C -.-> G[("Zustand<br/>useFiltersStore<br/>fuente única de verdad")]
    G -.-> C
```

**Capa 1 — Panel (Zustand).** Los filtros del panel se aplican en JavaScript
sobre la lista completa con `applyFilters`, una función **pura** exportada desde
`store/useFiltersStore.ts`. Ventaja doble: el resultado es instantáneo (no hay
ida y vuelta al servidor por cada tecla) y la función se puede probar sin DOM
(Fase 4). El estado vive en memoria: recargar la página vuelve a "Todas las
sucursales". Persistirlo en `localStorage` es un ajuste posterior.

**Capa 2 — Columnas (AG Grid).** Los filtros nativos por columna actúan sobre el
subconjunto que deja la Capa 1. Se comportan como en Excel y no requieren
código propio. En dos columnas se ajusta el valor que ve el filtro con
`filterValueGetter`: en *Sucursal* se filtra por nombre y no por UUID, y en
*Estado* por la etiqueta en español.

**Capa 3 — Orden y paginación.** Client-side, con selector de 10/25/50/100
filas. Al superar ~1000 vehículos se migra a *server-side* (Fase 3): la Capa 1
pasará a construir condiciones de PostgREST (`.gte()`, `.lte()`, `.eq()`,
`.ilike()`) en lugar de filtrar en memoria, y AG Grid usará su Infinite Row
Model. Los índices de `vehicles` ya están pensados para ese cambio.

**Un solo control de sucursal.** El supuesto S7 pedía el selector de sucursal en
el panel y el S2 en el header. Se implementó una única instancia en el header —
es un filtro estructural, siempre visible— y el panel muestra la sucursal activa
como un chip de resumen. A pedido del dueño (2026-12) el control definitivo se
movió al panel de filtros, junto al resto; el header quedó solo con marca y
usuario. La decisión quedó registrada para que el cliente la confirme o la
corrija.

## Estrategia de seguridad

```mermaid
flowchart LR
    subgraph Navegador
        K["anon key<br/>(pública por diseño)"]
        J["JWT de sesión<br/>(solo tras login)"]
    end
    K --> P["PostgREST"]
    J --> P
    P --> R{{"RLS en PostgreSQL"}}
    R -->|"rol anon"| A1["SELECT vehicles<br/>where status = 'available'"]
    R -->|"rol authenticated"| A2["SELECT total<br/>+ INSERT / UPDATE / DELETE"]
    R -.->|"sin política"| X["DENEGADO por defecto"]
    SR["service_role<br/>bypasea RLS"] -.->|"NUNCA en el frontend"| P
```

Cuatro capas, de afuera hacia adentro:

1. **Validación en el cliente (Zod).** Cada celda se valida con el mismo esquema
   que describe la tabla antes de hacer la petición. No es seguridad —el cliente
   siempre puede mentir— pero evita viajes inútiles y da mensajes inmediatos.
2. **Validación en la base (restricciones `check`, `not null`, `unique`).**
   Línea de defensa independiente del frontend: un año 1800 o un precio
   negativo se rechazan aunque alguien construya la petición a mano.
3. **Autorización en la base (RLS).** La decisión de *quién puede qué* no está
   en el código de la aplicación sino en Postgres. La `anon key` está expuesta en
   el bundle por diseño: lo que protege los datos es que esa clave solo puede
   leer disponibles. Un error común —y grave— sería filtrar en JavaScript y
   enviar todo el stock al navegador; acá el dato sensible no sale del servidor.
4. **Ausencia de secretos en el cliente.** La `service_role` y la contraseña de
   la base no aparecen en el repositorio ni en Vercel para el frontend. No hay
   backend propio, así que no hay superficie adicional que atacar.

**Amenazas cubiertas y no cubiertas en esta fase:**

| Riesgo | Estado en la demo |
| --- | --- |
| Visitante lee stock no publicado (vendidos, reservas, notas internas) | Cubierto por RLS |
| Visitante escribe o borra datos | Cubierto: no existen políticas de escritura para `anon` |
| Filtrado de credenciales por bundle | Cubierto: solo viaja la `anon key` |
| Dos administradores pisan el mismo campo | **No cubierto**: hay un solo admin (S1). Se resuelve con optimistic locking sobre `updated_at` en la Fase 2 |
| Robo de sesión (XSS) | Mitigado: React escapa el texto y no se usa `innerHTML` con datos. Falta endurecer cabeceras CSP en la Fase 4 |
| Fuerza bruta sobre el login | Mitigado por el rate limit propio de Supabase Auth. MFA en la Fase 6 |
| Borrado accidental | Mitigado por la confirmación; sin papelera. Soft delete en la Fase 2 |

## Estructura del código del panel

```text
apps/admin/src/
├── main.tsx                     # arranque: React + BrowserRouter + estilos
├── App.tsx                      # rutas (/login pública, / protegida) + ToastStack
├── lib/supabase.ts              # cliente, validación de env, traducción de errores
├── schemas/                     # Zod: contrato de datos compartido
│   ├── branch.ts
│   └── vehicle.ts               # + validación por campo y formateadores es-AR
├── store/
│   ├── useAuthStore.ts          # sesión y estado de autenticación
│   └── useFiltersStore.ts       # filtros + applyFilters/countActiveFilters/collectBrands
├── features/
│   ├── auth/                    # LoginPage, useAuth, RequireAuth
│   └── vehicles/                # VehiclesPage, VehiclesGrid, VehiclesFilters,
│                                # useVehicles (datos), columns (definición AG Grid)
├── components/
│   ├── Header.tsx               # marca, selector de sucursal, usuario, salir
│   └── Toast.tsx                # store + pila de avisos (role="status")
└── styles/global.css            # tokens, layout, tema oscuro de la grilla
```

Criterios de organización:

- **Por dominio, no por tipo de archivo.** Todo lo de vehículos está en
  `features/vehicles/`; los componentes transversales en `components/`.
- **Datos separados de la vista.** `useVehicles.ts` concentra Supabase y
  `columns.ts` la definición de la grilla: `VehiclesGrid.tsx` queda como capa de
  presentación y se puede probar sin red.
- **Lógica pura aislada.** `applyFilters`, `countActiveFilters`, `collectBrands`,
  `parseVehicleField` y `parseVehicleRow` no tocan el DOM ni la red, que es lo
  que hace viable la suite de Vitest de la Fase 4 sin reescribir nada.
- **Sin dependencias de más.** Ocho dependencias de runtime: `react`,
  `react-dom`, `react-router-dom`, `@supabase/supabase-js`, `ag-grid-community`,
  `ag-grid-react`, `zustand`, `zod`. No hay librería de componentes, de
  formularios ni de peticiones: el panel no las necesita.

## Accesibilidad

Reglas aplicadas en la demo y verificables en el código:

- `label` asociado a cada campo (`htmlFor`/`id`) en login, filtros y selector de
  sucursal.
- Errores con `aria-invalid` y `aria-describedby` apuntando al mensaje.
- Avisos con `role="status"` y `aria-live="polite"`; errores de formulario con
  `role="alert"`. El contador de resultados también es un región viva.
- Foco visible en toda la interfaz (`:focus-visible`) y estados `disabled` en los
  botones mientras hay una operación en curso.
- Contraste AA sobre la paleta oscura y soporte de `prefers-reduced-motion`.
- Navegación por teclado dentro de la grilla provista por AG Grid (flechas,
  Enter para editar, Escape para cancelar, Tab para salir de la celda y guardar).

La auditoría completa con lector de pantalla y las correcciones finas son parte
de la Fase 4.

## Documentación relacionada

- [`README.md`](README.md) — puesta en marcha de la demo.
- [`database.md`](database.md) — tablas, índices y políticas.
- [`roadmap.md`](roadmap.md) — fases siguientes.
- [`demo-guide.md`](demo-guide.md) — guion para mostrarla al cliente.
