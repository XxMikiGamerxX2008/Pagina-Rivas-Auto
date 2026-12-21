# Demo — Gestión de vehículos multi-sucursal

Panel de administración de stock para la concesionaria **Eskina**
(Gualeguaychú, Entre Ríos) y página pública asociada, sobre un backend
Supabase compartido.

Esta es la **Fase 0**: una demo funcional cuyo único objetivo es validar el
flujo de trabajo con el cliente antes de invertir en la versión definitiva.
Por eso se priorizó que funcione de punta a punta sobre cualquier otro
criterio; lo que quedó fuera se documenta en [`roadmap.md`](roadmap.md) como
ajuste futuro, no se improvisó.

## Qué incluye la demo

| Funcionalidad | Estado |
| --- | --- |
| Login de administrador con usuario `admin` y contraseña (Supabase Auth) | Funcional |
| Grilla de vehículos con edición inline por celda y autoguardado | Funcional |
| Reversión automática y aviso de error cuando la base rechaza un cambio | Funcional |
| Selector de sucursal con opción "Todas" (2 sucursales) | Funcional |
| Panel de filtros: sucursal, rango de km, rango de precio, estado, marca | Funcional |
| Filtros nativos por columna (texto, número y fecha), orden y paginación | Funcional |
| Alta de ficha nueva y borrado con confirmación | Funcional |
| Validación de datos en el cliente (Zod) y en la base (`check`, `unique`) | Funcional |
| Seguridad por Row Level Security: el público solo lee stock disponible | Funcional |
| Base con 2 sucursales y 30 vehículos de ejemplo para probar filtros | Funcional |
| Documentación completa (arquitectura, base, hoja de ruta, despliegue, demo) | Funcional |

## Qué NO incluye

| Fuera de alcance | Dónde se resuelve |
| --- | --- |
| Registro de usuarios, roles y permisos por sucursal | Fase 6 |
| Múltiples usuarios editando a la vez (control de conflictos) | Fase 2 |
| Importación y exportación Excel/CSV | Fase 5 |
| Pegado masivo desde una planilla | Fase 2 |
| Historial de cambios / auditoría | Fase 5 |
| Borrado con papelera (soft delete) | Fase 2 |
| Búsqueda full-text y paginación en el servidor | Fase 3 |
| Subida de fotos y ficha pública conectada a la base | Fase 1 |
| Pruebas automatizadas (unitarias y E2E) | Fase 4 |
| Filtros guardados y persistencia de preferencias | Fase 2 / 3 |

## Stack

| Capa | Tecnología | Versión usada |
| --- | --- | --- |
| Frontend del panel | React + TypeScript estricto | 19.3 / 5.9 |
| Empaquetado y dev server | Vite | 7.3 |
| Grilla de datos | AG Grid Community | 36.3 |
| Estado de filtros y sesión | Zustand | 5.1 |
| Validación de datos | Zod | 4.6 |
| Ruteo | react-router-dom | 7.18 |
| Backend | Supabase (PostgreSQL, Auth, PostgREST, RLS) | supabase-js 2.119 |
| Página pública | Vite + JavaScript modular (preexistente) | Vite 6 |
| Despliegue | Vercel (panel) + Supabase (datos) | — |

Solo ocho dependencias de runtime en el panel. No hay librería de componentes,
de formularios ni de fetching: la demo no las necesita y cada una restaría
claridad.

## Estructura del repositorio

```text
Pagina-Concesionaria/
├── README.md                 # ── Índice general del repositorio
├── AGENTS.md                 #    reglas de proyecto
├── package.json              #    orquestador de scripts (sin dependencias)
│
├── apps/
│   ├── web/                  # ── Página pública (era la raíz del repo)
│   │   ├── index.html
│   │   ├── src/              #    css, js y tests unitarios
│   │   ├── public/           #    imágenes WebP y fuentes
│   │   ├── assets-src/       #    fuentes de imagen (no se sirven)
│   │   ├── scripts/          #    optimize-images.py, fetch-stock-cars.mjs
│   │   ├── tests/e2e/        #    Playwright
│   │   ├── package.json      #    dev en puerto 4310, preview en 4311
│   │   └── README.md
│   │
│   └── admin/                # ── Panel de administración (antes admin-app/)
│       ├── package.json      #    dev, build, preview, lint, typecheck
│       ├── vite.config.ts    #    puerto 4320
│       ├── tsconfig.json     #    TypeScript estricto
│       ├── eslint.config.js
│       ├── index.html
│       ├── .env.example      #    variables de entorno
│       └── src/
│           ├── main.tsx      #    arranque
│           ├── App.tsx       #    rutas + avisos
│           ├── lib/supabase.ts   # cliente real o adaptador demo
│           ├── demo/         #    localClient.ts, config.ts, seed.json (modo local)
│           ├── schemas/      #    branch.ts, vehicle.ts (Zod)
│           ├── store/        #    useAuthStore.ts, useFiltersStore.ts
│           ├── features/auth/    # LoginPage, useAuth, RequireAuth
│           ├── features/vehicles/# VehiclesPage, VehiclesGrid, VehiclesFilters,
│           │                 #    useVehicles, columns
│           ├── components/   #    Header.tsx, Toast.tsx
│           └── styles/global.css
│
├── supabase/                 # ── Backend
│   ├── migrations/001_init.sql … 010_stock_business_rules.sql
│   ├── seed/001_seed.sql
│   ├── local/                #    soporte Podman para validar SQL/RLS
│   └── README.md
│
└── docs/                     # ── Documentación
    ├── README.md             #    este archivo
    ├── architecture.md
    ├── database.md
    ├── roadmap.md
    ├── deployment.md
    ├── client-questions.md
    ├── demo-guide.md
    └── developer-notes.md
```

> El sitio público se reorganizó en `apps/web/` (antes estaba en la raíz) y el
> panel pasó de `admin-app/` a `apps/admin/`. El movimiento fue de rutas, no de
> lógica: cada app conserva sus rutas internas, su `package.json` y su configuración.
> La raíz es solo un orquestador; no hay workspaces. Antes se había descartado
> mover el sitio para no alterar la demo; la decisión quedó registrada en
> [`developer-notes.md`](developer-notes.md) y se concretó recién con esta
> reorganización. Para el índice general, ver [`../README.md`](../README.md).

## Requisitos previos

| Requisito | Versión mínima | Comprobación |
| --- | --- | --- |
| Node.js | 20.19 | `node -v` |
| npm | 10 | `npm -v` |
| Cuenta en Supabase | plan Free | **solo si se quiere conectar el backend** |
| Cuenta en Vercel | plan Hobby | solo para desplegar |
| Supabase CLI + Docker | opcional | solo para el flujo local de base de datos |

## Modo demo local (sin Supabase)

Es el modo activo ahora: las variables `VITE_*` están vacías y el panel usa un
adaptador que guarda los datos en `localStorage`. No hay backend, no se hace
deploy y no se conecta con la página pública.

```bash
cd apps/admin
npm install
npm run dev        # http://localhost:4320
```

Alternativa servida desde el build:

```bash
cd apps/admin
npm run build
npm run preview    # http://localhost:4320
```

Credenciales: usuario `admin`, contraseña `123456`. El encabezado muestra el
chip **Demo local** y el pie aclara que los cambios quedan en el navegador.

| Acción | Dónde |
| --- | --- |
| Editar celdas, filtrar, alta y baja | Igual que con Supabase |
| Persistencia | `localStorage` (`eskina-admin-demo:v2`), sobrevive a F5 |
| Pasar a Supabase | Completar `apps/admin/.env` con URL y anon key |

## Puesta en marcha con Supabase (más adelante)

### 1. Crear el proyecto en Supabase

1. Entrar a <https://supabase.com> → **New project**.
2. Elegir organización, nombre (por ejemplo `eskina-demo`), contraseña de base
   de datos (guardarla en un gestor) y región cercana (por ejemplo
   *South America (São Paulo)*).
3. Esperar a que el proyecto quede **Active** y copiar el *Project ref*: es el
   subdominio de la URL `https://tu-proyecto.supabase.co`.

### 2. Crear el esquema y las políticas

Abrir **SQL Editor → New query** y ejecutar, en este orden, los archivos del
repositorio:

```bash
supabase/migrations/001_init.sql   # enums, tablas, índices, trigger updated_at
supabase/migrations/002_rls.sql    # habilita RLS y crea las políticas
supabase/migrations/003…009        # catálogo, fotos, formulario, 2 sucursales
supabase/migrations/010_stock_business_rules.sql  # dominio/VIN, ubicaciones físicas, roles, estados, fechas, publicación
supabase/seed/001_seed.sql         # 5 ubicaciones físicas + 30 vehículos de ejemplo
```

Los tres son idempotentes: se pueden re-ejecutar sin duplicar datos. Ver
[`../supabase/README.md`](../supabase/README.md) para el flujo alternativo con
Supabase CLI y Docker (`supabase start` + `supabase db reset`).

Sin proyecto Supabase todavía, `bash supabase/local/setup.sh` levanta un
Postgres con Podman, aplica los tres archivos y verifica RLS. **No habilita el
login**: para eso hace falta el proyecto real y su clave `anon`.

### 3. Crear el usuario administrador

La demo no tiene registro público (supuesto acordado): la cuenta se crea a mano.

1. **Authentication → Users → Add user → Create new user**.
2. Email: `admin@eskina.local`. Contraseña temporal: `123456` (cambiarla al
   terminar la demo). En la app se escribe solo `admin`: `resolveAuthEmail`
   completa el dominio antes de llamar a Supabase Auth.
3. Marcar **Auto Confirm User** (si no, el primer login fallará con "email no
   confirmado").
4. **Authentication → Providers → Email**: dejar *Email* habilitado.
5. **Authentication → URL Configuration → Site URL**: `http://localhost:4320`.

### 4. Configurar las variables de entorno

Copiar de **Project Settings → API** la *Project URL* y la *anon public* key, y
crear el archivo `.env` del panel:

```bash
cd apps/admin
cp .env.example .env
```

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key-aqui
```

> La clave `anon` es pública por diseño: lo que protege los datos es RLS.
> La clave `service_role` **nunca** se copia en este archivo ni en Vercel.

### 5. Instalar y ejecutar

```bash
cd apps/admin
npm install
npm run dev
```

Abrir <http://localhost:4320> e iniciar sesión con usuario `admin` y la
contraseña temporal del paso 3.

### 6. Verificación rápida de que todo quedó bien

```bash
cd apps/admin
npm run typecheck   # TypeScript estricto sin errores
npm run lint        # ESLint sin errores
npm run build       # compilación de producción
```

Si el login muestra "Configuración incompleta", faltan las variables del paso 4.
Si muestra "No se pudieron cargar los datos" con un mensaje de RLS o de red,
revisar que las migraciones se hayan ejecutado y que la URL del proyecto sea
correcta.

## Cómo probar la demo (flujo sugerido)

1. **Iniciar sesión** en `http://localhost:4320` con la cuenta del
   administrador. Comprobar el spinner durante la validación y que una
   contraseña incorrecta muestra un mensaje claro sin salir de la página.
2. **Recorrer la grilla**: 30 vehículos de 2 sucursales, con precio en pesos,
   kilometraje con separador de miles y estado coloreado. Mover el ancho de una
   columna y ordenar por precio.
3. **Editar una celda**: doble clic sobre el precio de cualquier unidad,
   escribir un valor nuevo y hacer clic fuera. El cambio se guarda solo.
   Después escribir un valor inválido (por ejemplo un año `1800`) y comprobar
   que la celda se revierte y aparece el aviso rojo con el motivo.
4. **Filtrar**: elegir una ubicación física, luego una
   marca y un rango de kilómetros en el panel. Comprobar el contador
   "X de Y vehículos" y usar **Limpiar filtros**.
5. **Verificar persistencia**: recargar la página (F5) y confirmar que el precio
   editado sigue igual. Opcional: abrir la consola del navegador y comprobar que
   la petición `PATCH` devolvió la fila con `updated_at` renovado.
6. **Probar el alta y la baja**: **Nuevo vehículo** abre el formulario completo (marca predefinida, fotos múltiples) y crea la ficha; luego **Eliminar seleccionada** la borra con confirmación.
   valores por defecto; completarla, seleccionarla y usar **Eliminar
   seleccionada**. Cerrar sesión con **Salir** y comprobar que la ruta protegida
   vuelve al login.

Para la reunión con el cliente existe un guion paso a paso de 10-15 minutos en
[`demo-guide.md`](demo-guide.md).

## Documentación

| Documento | Contenido |
| --- | --- |
| [`architecture.md`](architecture.md) | Diagrama de componentes, flujos de login/carga/edición, justificación de AG Grid, estrategia de filtros y de seguridad |
| [`database.md`](database.md) | Diagrama ER, tablas, tipos, restricciones, índices y políticas RLS con su SQL |
| [`roadmap.md`](roadmap.md) | **Documento central**: fases 0 a 7 con tareas, criterios de aceptación, dependencias y riesgos |
| [`deployment.md`](deployment.md) | Despliegue en Vercel, entornos dev/prod de Supabase, variables por entorno, migraciones en producción y smoke tests |
| [`client-questions.md`](client-questions.md) | Preguntas pendientes para el cliente, con la respuesta asumida en la demo y su prioridad |
| [`demo-guide.md`](demo-guide.md) | Guion de la demostración: qué hacer en pantalla, qué decir y qué responder |
| [`developer-notes.md`](developer-notes.md) | Supuestos asumidos, riesgos técnicos, qué validar antes de la Fase 1 y checklist de demo lista |
| [`../supabase/README.md`](../supabase/README.md) | Ejecución de migraciones, seed y pruebas de RLS |

## Convenciones del código

- **TypeScript estricto** en todo el panel: `strict`, `noUnusedLocals`,
  `noUnusedParameters`, `noImplicitOverride`, `noFallthroughCasesInSwitch` y
  `verbatimModuleSyntax`. `npm run build` ejecuta `tsc --noEmit` antes de
  empaquetar, de modo que no hay forma de compilar con errores de tipos.
- **Comentarios en español; identificadores en inglés.**
- **Nunca `innerHTML` con datos del usuario.** React escapa el texto por
  defecto y no se usa renderizado crudo en ningún punto.
- **Errores explícitos**: cada operación de red va dentro de `try/catch` y se
  traduce a un mensaje en español (`describeSupabaseError`, `describeAuthError`)
  que se muestra en un aviso emergente.
- **Estados de carga visibles**: spinner en el login, overlay de carga en la
  grilla, barra de progreso mientras se guarda y botón **Salir** deshabilitado
  durante una operación.
- **Validación en dos niveles**: Zod en el cliente para feedback inmediato y
  restricciones en la base como verdad definitiva.
- **Sin commits automáticos**: el repositorio se entrega con los cambios en el
  árbol de trabajo.
