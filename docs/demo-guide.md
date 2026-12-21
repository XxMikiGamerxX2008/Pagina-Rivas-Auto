# Guía de demostración — Panel de stock (Demo Fase 0)

Guion de **10 a 15 minutos** para mostrar la demo del panel de administración de stock
de Concesionaria Eskina en una videollamada con el cliente. El objetivo no es vender
tecnología: es validar que el flujo de trabajo (cargar, editar, filtrar y vender) se
parezca a lo que la concesionaria necesita, y salir de la reunión con confirmaciones
concretas para la Fase 1. Acompañar con [`docs/client-questions.md`](client-questions.md)
y [`docs/roadmap.md`](roadmap.md).

## Preparación previa (checklist)

Hacer esto **el día anterior** y repasar los primeros 10 minutos antes de la llamada.

Para la demo actual se usa el **modo local**: no hace falta proyecto de Supabase.
Solo `cd apps/admin && npm run dev`, usuario `admin`, contraseña `123456`. El
encabezado debe mostrar el chip **Demo local**. Para mostrar el rol operario,
ingresar `operario` (misma contraseña): la grilla queda en solo lectura. Si en
el futuro se demo sobre Supabase, completar también el checklist siguiente:

- [ ] Proyecto de Supabase creado, con las migraciones `supabase/migrations/001_init.sql`
      a `supabase/migrations/010_stock_business_rules.sql` aplicadas.
- [ ] Seed cargado (`supabase/seed/001_seed.sql`): debe haber **5 ubicaciones
      físicas y 30 vehículos**. El seed es idempotente: se puede reejecutar sin
      duplicar datos.
- [ ] Usuarios creados a mano en Supabase (Authentication → Add user):
      `admin@eskina.local` (administrador) y `operario@eskina.local` (solo
      lectura), **Auto Confirm User** activado y contraseña temporal `123456`.
      El alta en Auth crea el perfil como operario; promover al admin con
      `update public.profiles set role='admin' where id='<uid>';`. En el login
      se escribe solo el nombre; la app completa el dominio.
- [ ] Panel corriendo: `apps/admin/.env` completo con `VITE_SUPABASE_URL`
      (`https://tu-proyecto.supabase.co`) y `VITE_SUPABASE_ANON_KEY`, y servidor de
      desarrollo levantado:

      ```bash
      cd apps/admin
      npm run dev   # abre http://localhost:4320
      ```

- [ ] **Sesión sin iniciar**: la demo debe arrancar desde la pantalla de login.
- [ ] Dos pestañas abiertas: el panel (`http://localhost:4320`) y el sitio público actual.
- [ ] Navegador en pantalla completa, zoom al 100 %, notificaciones del sistema en silencio.
- [ ] Red estable probada (abrir el panel antes de la reunión y confirmar que carga los
      30 vehículos).
- [ ] **Plan B si falla internet**: capturas de pantalla de cada paso o una grabación
      previa de la demo completa.

Verificación rápida de datos (opcional, en el SQL Editor de Supabase):

```sql
select count(*) as vehiculos from public.vehicles;      -- debe dar 30
select count(*) as ubicaciones from public.branches;    -- debe dar 5
select count(*) as sin_dominio_ni_vin from public.vehicles where domain is null and vin is null;  -- 0
select count(*) as sin_notas from public.vehicles where notes is null or btrim(notes) = '';       -- 0
```

## Tabla de tiempos

| # | Paso | Duración | Acumulado | Qué se muestra |
| --- | --- | ---: | ---: | --- |
| 1 | Apertura y contexto | 1:00 | 1:00 | Qué es y qué no es la demo |
| 2 | Login y seguridad | 2:00 | 3:00 | Pantalla de acceso; sin sesión no se ve nada |
| 3 | Vista general de la grilla | 2:00 | 5:00 | 5 ubicaciones y 30 vehículos; orden de columnas según el Excel del cliente; semáforo de colores en "Fecha ingreso" |
| 4 | Editar una celda en vivo | 3:00 | 8:00 | Autoguardado de un precio; error y reversión |
| 5 | Estado "Vendido" | 1:30 | 9:30 | Cambio de condición (Disponible / No disponible / Reservado / Vendido), notas opcionales; la celda "Fecha ingreso" pasa a verde |
| 6 | Filtros | 2:00 | 11:30 | Ubicación física, marca, condición, km, precio y limpieza |
| 7 | Crear y eliminar una ficha | 1:30 | 13:00 | "Nuevo vehículo" (formulario) y "Eliminar seleccionada" |
| 8 | Persistencia | 1:00 | 14:00 | Recargar (F5): el cambio sigue ahí |
| 9 | Cierre y próximos pasos | 1:00 | 15:00 | Feedback, preguntas pendientes y Fase 1 |

## Paso 1 · Apertura y contexto (1 min)

**Qué hacer en pantalla:** mostrar la pestaña del panel detenida en la pantalla de login
("Concesionaria Eskina · Panel de administración · Gestión de stock por ubicación física · Demo
Fase 0"). No tocar nada todavía.

**Qué decir:**

> "Esto que se ve es una **demo funcional**, no el producto terminado. La construimos
> antes de invertir en la versión definitiva para que ustedes prueben el flujo real y nos
> digan qué falta y qué sobra. Los datos son de ejemplo: 5 ubicaciones físicas y 30 vehículos
> inventados, pero **todo lo que hagamos hoy se guarda de verdad** en una base de datos,
> igual que en el sistema final. La página pública ya está preparada para leer estos
> datos; lo que todavía no está es la puesta en marcha (credenciales, fotos y carga
> real), la carga desde Excel y las fotos. Lo vamos a repasar al final, con una
> lista de preguntas concretas para ustedes."

**Si pregunta… "¿Cuánto de esto es real?"** → "La base de datos, el login y el guardado
son reales e idénticos a los de la versión final. Los 30 vehículos son de ejemplo."

## Paso 2 · Login y seguridad (2 min)

**Qué hacer en pantalla:**

1. Señalar los campos "Usuario" y "Contraseña", el botón **"Ingresar"** y el aviso al pie:
   "Usuario de la demo: admin".
2. Tipear una contraseña incorrecta a propósito y pulsar **"Ingresar"**: mostrar el
   spinner "Ingresando…" y el mensaje en rojo "Usuario o contraseña incorrectos.
   Verificá los datos de la cuenta."
3. Ingresar las credenciales correctas (`admin` + contraseña temporal `123456`) y
   pulsar **"Ingresar"**.

**Qué decir:**

> "El panel no se puede usar sin identificarse, y lo importante es que esto **no lo
> controla la página, lo controla la base de datos**: aunque alguien intentara conectarse
> por afuera del panel sin una sesión válida, la base solo le entrega los vehículos
> publicados y le bloquea cualquier modificación. No existe el registro abierto: las
> cuentas las creamos nosotros a mano, a pedido. En esta etapa es un solo usuario
> administrador; si más adelante hacen falta más permisos por ubicación, se
> agrega en una fase siguiente."

**Si pregunta… "¿Y si me olvido la contraseña?"** → "Hoy la restablecemos nosotros desde
la administración del sistema; la recuperación automática desde el login está prevista
para la versión definitiva." / **"¿Hace falta doble factor?"** → "No está en la demo; lo
anotamos como posible agregado (pregunta 1.4 del documento que les dejamos)."

## Paso 3 · Vista general de la grilla (2 min)

**Qué hacer en pantalla** (recorrer sin hacer clic):

1. Encabezado "Eskina · Panel de stock" con el contador "**30 de 30 vehículos en
   pantalla**", el email del usuario y el botón **"Salir"** (el selector de ubicación
   vive en el panel de filtros).
2. Panel de filtros: selector "Ubicación física" en "Todas", rangos "Kilómetros" y "Precio (ARS)"
   con campos "Mín." y "Máx.", selectores "Estado" y "Marca", botón "Limpiar filtros" y
   contador "**30** de 30 vehículos".
3. Barra de acciones: **"Nuevo vehículo"**, **"Eliminar seleccionada"**, **"Recargar"** y la
   ayuda "Doble clic en una celda para editarla · el cambio se guarda al salir de la celda
   · última sincronización …".
4. Grilla: columnas Marca, Modelo, Año, Color, KM, Valor, Dominio, Tipo, Titular, F. Ingreso (con semáforo de colores), Ubicación física, Condición, Estado (Publicado/Sin Publicar), Fecha,
   VIN, Notas, Actualizado. Mostrar los estados coloreados
   (Disponible verde, Reservado ámbar, Vendido gris, En servicio azul), el tooltip al
   pasar el cursor sobre "Notas" y la paginación inferior (25 filas, opciones 10/25/50/100).

**Qué decir:**

> "Acá está todo el stock de las cinco ubicaciones en una sola pantalla: 30 vehículos de
> ejemplo con marcas y modelos del mercado real, desde un Fiat Mobi 2017 hasta una Ford
> Ranger 2025. Cada fila es una ficha y cada columna tiene su propio filtro y orden. Los
> colores del estado permiten ver de un vistazo qué hay disponible, qué está reservado,
> qué se vendió y qué está en el taller. La idea es reemplazar las planillas sueltas: una
> única fuente de datos, siempre al día, con control por ubicación física."

**Si pregunta… "¿Se puede ocultar una columna?"** → "Sí, desde el menú del encabezado de
cada columna; el ancho también se ajusta arrastrando el borde." / **"¿Y con muchos más
vehículos?"** → "La grilla pagina de a 10, 25, 50 o 100 filas. Si el stock superara unas
mil fichas, la paginación pasa a hacerse del lado del servidor: es un cambio previsto, no
un rediseño."

## Paso 4 · Editar una celda en vivo: el corazón de la demo (3 min)

**Qué hacer en pantalla:**

1. Localizar la **Toyota Hilux CD 4x4 SRV 2023** (Eskina Gualeguaychú, precio
   $ 42.900.000). **Doble clic** en la celda "Precio", escribir `41900000` y salir de la
   celda (clic en otra parte o Esc).
2. Señalar el indicador "Guardando cambios…" en el encabezado, el **toast verde** en la
   esquina inferior derecha (autocierre a los 5 segundos) y la columna "Actualizado" con
   la fecha y hora nuevas.
3. **Provocar un error a propósito**, con cualquiera de estas opciones:
   - Poner en "Año" un valor inválido como `1890`, o en "Precio" un número negativo.
   - Copiar en la celda "VIN" un VIN que ya exista en otra ficha.
   - Cortar la red (Wi-Fi apagado o modo sin conexión del navegador) e intentar un cambio.
4. Mostrar el **toast rojo** con el motivo (por ejemplo, "No se guardó el cambio: Ese
   valor ya existe en otra ficha (campo único duplicado, por ejemplo el VIN)." o "No se
   pudo conectar con Supabase. Revisá la conexión y las variables de entorno.") y cómo
   **la celda vuelve sola al valor anterior**. Restaurar la red si se cortó.

**Qué decir:**

> "Este es el punto central: se edita como en una planilla — doble clic, se escribe, se
> sale de la celda — pero a diferencia de una planilla **el cambio se guarda solo en la
> base de datos**, al instante. Fíjense que arriba dice 'Guardando cambios…' mientras
> trabaja y después aparece el aviso verde de confirmación. Y ahora lo más importante:
> cuando algo no está bien, el sistema **no guarda cualquier cosa**. Si el dato es
> inválido, si el VIN ya existe en otra ficha o si se corta internet, el cambio se
> revierte solo y aparece un aviso en rojo que explica el motivo. Es la diferencia clave
> con Excel: menos errores silenciosos y datos siempre consistentes."

**Si pregunta… "¿Y si me equivoco al escribir?"** → "La base rechaza lo inválido (precios
o kilómetros negativos, años fuera de rango, VIN duplicados). Un valor válido pero
equivocado se corrige editando de nuevo; deshacer automático e historial de cambios están
previstos para fases siguientes." / **"¿Los mensajes de error siempre en español?"** →
"Sí, todos los avisos explican qué pasó en lenguaje claro."

## Paso 5 · Marcar una unidad como "Vendido" (1:30 min)

**Qué hacer en pantalla:**

1. Buscar una unidad disponible (por ejemplo, **Toyota Etios XLS 1.5** en Eskina Principal).
   Doble clic en su celda "Estado".
2. En el desplegable, elegir el valor `sold` y salir de la celda: pasa a mostrar
   **"Vendido"** en gris.
3. Abrir un segundo la pestaña del **sitio público**: con la demo sin credenciales
   muestra los skeletons y un aviso de que no pudo cargar el catálogo. La página lee
   la misma base cuando se configura, así que la conexión es configuración, no
   desarrollo pendiente.

**Qué decir:**

> "El estado es lo que conecta el stock con la venta. Al marcar 'Vendido', la unidad deja
> de estar disponible, y la regla de la base ya publica únicamente lo 'Disponible': lo que
> se marque vendido en el panel no llega a la web. La página pública ya está preparada
> para leer esta misma base; lo que falta no es programar el catálogo sino conectar las
> credenciales y cargar las fotos y los datos reales. Mientras la demo corre sin esas
> credenciales, el sitio no puede mostrar stock (skeletons y un aviso), y por eso un cambio
> del panel todavía no se refleja ahí. Un detalle de honestidad: el desplegable de edición
> muestra por ahora los nombres internos en inglés (available, sold); la celda ya se ve en
> español y el ajuste de las listas es un cambio menor previsto para la Fase 2."

**Si pregunta… "¿El vendido se borra?"** → "No: queda guardado con estado 'Vendido',
visible solo en el panel. Si prefieren archivarlo de otra forma, es la pregunta 5.1 del
documento." / **"¿Se pueden publicar también los reservados?"** → "Asumimos que se
publica solo lo 'Disponible'. Si quieren mostrar reservados con un cartel, lo definimos
en Fase 1."

## Paso 6 · Filtrar el stock (2 min)

**Qué hacer en pantalla:**

1. En el encabezado, cambiar "Ubicación física" de "Todas" a **"Local Lavalle"**: el chip del
   panel muestra el nombre de la ubicación y el contador queda en "**7** de 30 vehículos".
2. Combinar criterios en el panel de filtros: "Marca" **Toyota** (5 en total), "Condición"
   **Disponible**, "Kilómetros" Mín. `0` Máx. `50000`, "Precio (ARS)"
   Mín. `20000000` Máx. `45000000`.
3. Mostrar el contador actualizándose en vivo y el botón **"Limpiar filtros (n)"** con la
   cantidad de filtros activos; pulsarlo y verificar que vuelve a "30 de 30 vehículos en
   pantalla".
4. Bonus: abrir el filtro propio de una columna (menú del encabezado, por ejemplo
   "Modelo") y mostrar el mensaje "Ningún vehículo coincide con los filtros
   seleccionados." cuando no hay resultados.

**Qué decir:**

> "Cuando el stock crece, lo importante es encontrar rápido. Arriba está el filtro
> principal, el de sucursal: cada casa ve su propio stock con un clic. Y acá se combinan
> criterios como los usaría un vendedor: 'Toyota, disponible, menos de 50.000 kilómetros,
> hasta 45 millones'. El contador siempre dice cuántas fichas quedan de un total, y con
> un botón se vuelve a ver todo. Estas consultas hoy llevan minutos de llamadas entre
> sucursales; acá son dos clics."

**Si pregunta… "¿Los filtros quedan guardados al recargar?"** → "En la demo no: al
recargar se vuelve a ver todo el stock. Guardar vistas favoritas es una mejora posible de
fases siguientes." / **"¿El filtro de sucursal y el del panel no se pisan?"** → "No: la
sucursal se maneja desde un único lugar, el encabezado; el panel solo la muestra como
resumen."

## Paso 7 · Crear una ficha nueva y eliminarla (1:30 min)

**Qué hacer en pantalla:**

1. Con "Sucursal" en una sucursal concreta (por ejemplo, "Eskina Principal"), pulsar
   **"Nuevo vehículo"**.
2. Mostrar el formulario ordenado: sucursal, marca (desplegable con marcas permitidas),
   modelo, versión, año, kilómetros, precio, categoría, estado, datos técnicos y fotos.
   Completar marca `Fiat`, modelo `Pulse`, año actual, km 0 y subir una foto.
3. Guardar: la grilla lleva la ficha a la vista, la deja seleccionada y aparece el toast
   verde "Vehículo creado."
4. Marcar el checkbox de la fila y pulsar **"Eliminar seleccionada"**. Aparece la
   confirmación del navegador "¿Eliminar definitivamente la ficha de Fiat Pulse (2026)?";
   aceptar y mostrar el toast verde "Ficha eliminada."

**Qué decir:**

> "Cuando ingresa una unidad — una permuta, un vehículo de fábrica — se abre un formulario
> corto y ordenado: marca de la lista, modelo, año, kilómetros, precio y fotos. La grilla
> sigue siendo la herramienta del día a día para corregir celdas, pero la carga inicial se
> hace una vez y bien. Y si una ficha se creó por error, se elimina con confirmación, para
> que no haya borrados accidentales. Un punto honesto: en esta demo **el borrado es
> definitivo**, no hay papelera; la eliminación recuperable está prevista para la Fase 2."

**Si pregunta… "¿Por qué la confirmación se ve 'del navegador'?"** → "Es un diálogo
estándar, puesto así a propósito para la demo; la versión definitiva trae uno propio con
el estilo de Eskina." / **"¿Puedo cargar varias fichas a la vez desde Excel?"** → "En la
demo no: el pegado masivo desde planilla es Fase 2 y el import/export de Excel es Fase 5."

## Paso 8 · Persistencia: recargar la página (1 min)

**Qué hacer en pantalla:**

1. Recordar en voz alta un cambio hecho antes (el precio de la Hilux en $ 41.900.000 o el
   Etios en estado "Vendido").
2. Pulsar **F5** y mostrar que la sesión sigue iniciada (no vuelve a pedir contraseña),
   el stock se recarga y el cambio **sigue ahí**, con "última sincronización" en una hora
   nueva. Notar que los filtros del panel volvieron a su estado inicial (limitación conocida).

**Qué decir:**

> "La prueba de fuego de cualquier sistema: cerrar y volver a abrir. Todo lo que
> modificamos hoy quedó guardado en la base de datos, no en el navegador. Si mañana
> entran desde otra máquina, van a ver exactamente lo mismo. Eso es lo que una planilla
> de Excel compartida no garantiza: acá hay **una sola versión de la verdad**, y es la de
> la base."

**Si pregunta… "¿Por qué los filtros se reiniciaron?"** → "En la demo los filtros viven
solo en memoria; es una limitación conocida y menor, persistirlos es un ajuste de fases
siguientes." / **"¿Hace falta cerrar sesión?"** → "No es obligatorio: la sesión se
mantiene. El botón 'Salir' del encabezado está para cuando se comparte la máquina."

## Paso 9 · Cierre y próximos pasos (1 min)

**Qué hacer en pantalla:** volver a la vista completa ("Todas", sin filtros). Opcional:
pulsar **"Salir"** para mostrar que se vuelve al login. Compartir pantalla de
`docs/client-questions.md` y `docs/roadmap.md` (o enviarlos por email durante la llamada).

**Qué decir:**

> "Recapitulando: hoy vimos el stock de las dos sucursales en una sola pantalla, edición
> que se guarda sola y se protege contra errores, estados que en la versión final van a
> manejar lo que se publica en la web, filtros para encontrar cualquier unidad en
> segundos, y alta y baja de fichas. Lo que sigue depende de ustedes: les dejamos un
> documento con 33 preguntas, cada una con la respuesta que asumimos acá; alcanza con que
> nos digan 'confirmo' o 'corrijo'. De esas preguntas, 20 definen la Fase 1: dejar la
> página pública leyendo esta base en producción (el catálogo ya está desarrollado: faltan
> credenciales, fotos y contenido), agregar los campos que falten (patente, versión) y
> dejar el sistema desplegado y usable en serio. Pedimos también feedback libre: qué les
> resultó raro, qué les sobró y qué extrañaron de su planilla actual."

**Si pregunta… "¿Cuándo estaría listo para usar en serio?"** → "Depende de cuándo
tengamos las respuestas de las preguntas que afectan la Fase 1. Con eso damos un plan de
trabajo con alcances cerrados; preferimos no prometer fechas en caliente."

## Preguntas frecuentes del cliente

| Pregunta | Respuesta breve |
| --- | --- |
| ¿Esto ya está terminado? | No: es una demo funcional (Fase 0) para validar el flujo. La versión definitiva se construye sobre esta base, con las correcciones que surjan de `client-questions.md`. |
| ¿Qué pasa si dos personas editan a la vez? | En esta etapa hay un solo usuario administrador. Si dos personas editaran la misma celda, gana el último cambio guardado. El trabajo multiusuario con permisos se define en la Fase 1 según las respuestas 1.1 a 1.3. |
| ¿Puedo cargar el stock desde Excel? | En la demo no. El pegado masivo desde planilla es Fase 2 y el import/export de Excel es Fase 5. Si hoy tienen un Excel con el stock, enviarlo: define la carga inicial (preguntas 5.3 y 7.1). |
| ¿Cuánto cuesta mantenerlo? | El panel se aloja en Vercel y los datos en Supabase; ambos tienen planes gratuitos que cubren de sobra el volumen de una concesionaria de este tamaño. Si el uso creciera, el costo escala con el consumo y se avisa antes. |
| ¿Mis datos están seguros? | Sí: la base aplica reglas de seguridad por fila. Sin sesión iniciada solo se leen los vehículos publicados; escribir exige estar identificado. Las llaves de administración nunca viajan al navegador y la base hace respaldos automáticos. |
| ¿Se puede usar desde el celular? | El panel está pensado para escritorio. Se puede abrir desde un celular, pero la grilla no resulta cómoda para editar. Para uso de mostrador conviene una PC; una vista móvil es una mejora posible de fases siguientes. |
| ¿Qué pasa si se cae internet? | El panel no puede leer ni guardar: los cambios intentados se revierten solos con un aviso en rojo que explica qué pasó. Al volver la conexión se pulsa "Recargar" y se sigue; ningún cambio queda a medias. |
| ¿Puedo volver atrás un cambio? | Un dato equivocado se corrige editándolo de nuevo (la celda guarda al salir). No hay botón "deshacer" ni historial en la demo, y el borrado de fichas es definitivo. Historial y papelera están previstos para fases siguientes. |
| ¿Por qué los desplegables están en inglés? | Limitación conocida de la demo: la celda se ve en español ("Disponible", "Vendido"), pero la lista de edición muestra los valores internos. Es un ajuste menor previsto para la Fase 2. |
| ¿Quién ve los vehículos "Vendidos"? | Solo el panel. La página pública, cuando lee la base, recibe únicamente las unidades en estado "Disponible": lo decide la política de la base, no el sitio. |
| ¿Cuándo estaría listo para usar en serio? | La Fase 1 (sitio conectado a la base, campos adicionales y despliegue en Vercel + Supabase) arranca en cuanto estén confirmadas las 20 preguntas marcadas `[AFECTA FASE 1]`. El detalle está en `docs/roadmap.md`. |

## Qué NO mostrar / qué evitar

- **No prometer fechas cerradas.** Si el cliente insiste, comprometer "un plan con fechas
  dentro de los días posteriores a recibir las respuestas", nunca una fecha en vivo.
- **No mostrar el código** (editor, terminal, DevTools). La conversación es sobre el flujo
  de trabajo. Si preguntan el stack, una frase alcanza: "React con una grilla profesional,
  base de datos Postgres en Supabase y alojamiento en Vercel; todo estándar de mercado".
- **No abrir el panel de Supabase con la llave `service_role` visible** (ni la pantalla de
  API Keys). Si hace falta mostrar la base, usar solo el SQL Editor con la consulta de
  conteo de la preparación.
- **No hacer cambios masivos en los datos de demo antes de la reunión.** La grilla debe
  mostrar los 30 vehículos del seed con estados variados para que los filtros tengan
  sentido. Si se ensuciaron los datos, reejecutar el seed (es idempotente).
- **No usar la cuenta ni los datos reales del cliente sin avisar.** La demo trabaja con
  datos de ejemplo a propósito; mezclarlos con información real confunde y expone.
- **No depender del corte de red como único error.** Si la conexión de la reunión es
  inestable, usar el error de dato inválido o de VIN duplicado, que no dependen de la red.
- **No negar las limitaciones** (borrado definitivo, desplegables en inglés, filtros no
  persistentes, sin Excel, sin fotos): mencionarlas antes de que las descubran genera más
  confianza que omitirlas.

## Cierre y próximos pasos

1. **Durante la reunión**: pedir feedback explícito — "qué les resultó raro, qué les
   sobró, qué extrañaron de su planilla actual" — y anotar todo textual.
2. **Enviar el mismo día**, por email:
   - [`docs/client-questions.md`](client-questions.md), pidiendo responder cada pregunta
     con **Confirmo** o **Corrijo** (33 preguntas; 20 afectan la Fase 1).
   - [`docs/roadmap.md`](roadmap.md), con el detalle de la **Fase 1**: conectar la página
     pública a la base de datos, incorporar los campos que se confirmen en la pregunta
     3.1 y desplegar el panel definitivo en Vercel + Supabase.
   - De ser posible, el acceso a la demo (URL + credenciales de prueba) para que el
     cliente la pruebe por su cuenta antes de responder.
3. **Acordar una fecha de seguimiento** (por ejemplo, una semana) para repasar las
   respuestas y cerrar el alcance de la Fase 1.
