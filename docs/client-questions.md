# Preguntas pendientes con el cliente

Documento de trabajo de la **Demo Fase 0** del panel de stock de Concesionaria Eskina.

La demo se construyó sobre una serie de supuestos (S1 a S12) para poder mostrar algo
funcional cuanto antes. Este documento convierte esos supuestos en preguntas concretas:
cada una incluye **la respuesta que la demo ya asumió**, de modo que el cliente solo
necesita **confirmar o corregir**, sin redactar nada desde cero.

## Cómo responder

- Recorra las preguntas y marque en cada una: **Confirmo** (la respuesta asumida es
  correcta) o **Corrijo** (escriba la respuesta correcta al lado).
- Puede responder por email citando el número de pregunta (por ejemplo: "3.2: corrijo,
  el VIN debe ser obligatorio"). No hace falta responder todo de una vez.
- Etiquetas de prioridad: `[AFECTA FASE 1]` hay que resolverlo **antes de seguir
  construyendo**; `[PUEDE ESPERAR]` se resuelve en la Fase 2 o posterior.
- El plan de fases completo está en [`docs/roadmap.md`](roadmap.md).

## Resumen

| Bloque | Preguntas | Afectan Fase 1 |
| --- | ---: | ---: |
| 1. Usuarios y permisos | 5 | 3 |
| 2. Sucursales | 4 | 2 |
| 3. Campos del vehículo | 6 | 4 |
| 4. Página pública | 5 | 4 |
| 5. Flujo de trabajo y reglas de negocio | 5 | 3 |
| 6. Operación y despliegue | 5 | 2 |
| 7. Datos y migración inicial | 3 | 2 |
| **Total** | **33** | **20** |

## 1. Usuarios y permisos

La demo asume un único usuario administrador (`admin`, que internamente es
`admin@eskina.local`) con contraseña, sin roles ni autenticación de dos factores
(supuesto S1).

#### 1.1 ¿Cuántas personas cargarán y actualizarán el stock en el día a día? · `[AFECTA FASE 1]`

**Asumido en la demo:** una sola persona (el administrador) usa el panel; la cuenta se
crea a mano, no hay registro abierto desde el sistema.

#### 1.2 ¿Hace falta un usuario distinto por sucursal, que vea solo su propio stock? · `[AFECTA FASE 1]`

**Asumido en la demo:** no. El administrador ve las dos sucursales y puede filtrar por
cualquiera con el selector "Ubicación física" del panel de filtros (opción "Todas" incluida).

#### 1.3 ¿Quién puede cambiar un precio y quién puede marcar una unidad como "Vendido"? · `[AFECTA FASE 1]`

**Asumido en la demo:** la misma persona puede hacer todo; no hay permisos diferenciados
por acción (sin roles).

#### 1.4 ¿Hace falta autenticación de dos factores (MFA) para entrar al panel? · `[PUEDE ESPERAR]`

**Asumido en la demo:** no. El acceso es solo con usuario y contraseña.

#### 1.5 ¿Quién crea las cuentas de usuario y restablece las contraseñas? · `[PUEDE ESPERAR]`

**Asumido en la demo:** el responsable técnico, desde el panel de control de Supabase (la
demo no incluye recuperación de contraseña en el login).

## 2. Sucursales

La demo carga dos sucursales de ejemplo (supuesto S12) y cada vehículo pertenece
obligatoriamente a una (supuesto S2).

#### 2.1 ¿Las sucursales son exactamente estas tres? · `[AFECTA FASE 1]`

**Asumido en la demo:** sí: **Eskina Principal** y **Eskina Chevrolet**.
Las dos están en la misma ciudad; si en realidad son
sucursales de otras localidades, indicarlo.

#### 2.2 ¿Los datos de cada sucursal (dirección, teléfono, horarios) son correctos? · `[AFECTA FASE 1]`

**Asumido en la demo:** se usaron datos de ejemplo, las tres en Gualeguaychú:
casa central (Av. Rocamora 1245, +54 3446 42-1188), Norte (Av. Jorge Newbery 842,
+54 3446 43-2210) y Sur (Av. Los Tilos 3150, +54 3446 45-6040). Corregir lo que no
coincida y agregar horarios si corresponde.

#### 2.3 ¿Un vehículo puede trasladarse de sucursal? ¿Hay que dejar constancia? · `[PUEDE ESPERAR]`

**Asumido en la demo:** sí puede trasladarse, editando la celda "Sucursal" de la ficha.
No queda registro del traslado (no hay historial de movimientos).

#### 2.4 ¿Hace falta ver stock consolidado entre sucursales (por ejemplo, totales por marca)? · `[PUEDE ESPERAR]`

**Asumido en la demo:** no hay reportes consolidados. Se puede elegir "Todas" en el
selector de sucursal y filtrar por marca, pero sin totales ni cuadros resumen.

## 3. Campos del vehículo

La ficha de la demo tiene el mínimo viable (supuesto S3): sucursal, VIN, marca, modelo,
año, kilómetros, precio, color, estado y notas.

#### 3.1 ¿Falta algún campo que la concesionaria use en su trabajo diario? · `[AFECTA FASE 1]`

**Asumido en la demo:** con los campos actuales alcanza. Candidatos que suelen hacer
falta y hoy **no están**: patente/dominio, versión, cantidad de puertas, fotos, precio de
contado y financiado, costo o valor de toma en permuta, fecha de ingreso, vendedor
asignado, estado de la documentación/transferencia y garantía. Marcar cuáles son necesarios.

#### 3.2 ¿El VIN (número de chasis) debe ser obligatorio u opcional? · `[AFECTA FASE 1]`

**Asumido en la demo:** opcional, pero **único**: si se informa, no puede repetirse en
otra ficha (la base rechaza duplicados con un aviso en pantalla).

#### 3.3 ¿En qué moneda y con qué precisión se manejan los precios? · `[AFECTA FASE 1]`

**Asumido en la demo:** pesos argentinos (ARS), con dos decimales. La grilla los muestra
formateados en la columna "Precio" y el filtro dice "Precio (ARS)". No hay campo para
dólares ni para más de una moneda.

#### 3.4 En un vehículo 0 km, ¿los kilómetros se cargan en 0 o en un valor simbólico (50)? · `[PUEDE ESPERAR]`

**Asumido en la demo:** se acepta 0 como valor válido; no hay distinción especial para
unidades 0 km.

#### 3.5 ¿Hacen falta estados además de Disponible, Reservado, Vendido y En servicio? · `[AFECTA FASE 1]`

**Asumido en la demo:** esos cuatro alcanzan. Candidatos a sumar: "En tránsito" (viaja
entre sucursales), "Taller de terceros", "Publicado". Cada estado nuevo implica ajustes
en el panel y en la página pública.

#### 3.6 ¿Cómo se registra una reserva: nombre del cliente, seña y fecha de vencimiento? · `[PUEDE ESPERAR]`

**Asumido en la demo:** la reserva se anota como texto libre en "Notas" (una ficha de
ejemplo dice "Reservado a nombre de M. Ferreyra hasta el viernes"). No hay campos
estructurados de reserva ni alertas de vencimiento.

## 4. Página pública

El sitio público ya está preparado para leer el stock de Supabase: sin credenciales no
muestra vehículos de ejemplo (conserva los skeletons y luego un error) y, al configurarlas,
consume el stock publicado. Lo que falta para verlo en producción es aplicar las migraciones,
cargar los datos y las fotos, y desplegar.

#### 4.1 ¿El catálogo público debe leer los datos de Supabase en la Fase 1? · `[AFECTA FASE 1]`

**Asumido en la demo:** sí. El código ya lo hace cuando el sitio tiene las credenciales:
lo que se carga en el panel aparece en la página web sin duplicar trabajo. Lo que resta es
la puesta en marcha (migraciones, contenido y despliegue), no el desarrollo del catálogo.

#### 4.2 ¿Qué estados se publican en la página web? · `[AFECTA FASE 1]`

**Asumido en la demo:** solo las unidades "Disponible". Reservadas, vendidas y en
servicio quedan visibles únicamente en el panel.

#### 4.3 ¿Las fotos se suben desde el panel o las carga el equipo de marketing? · `[AFECTA FASE 1]`

**Asumido en la demo:** la ficha **no tiene fotos**; el sitio actual usa sus propias
imágenes estáticas. Definir quién carga las fotos y desde dónde es requisito para
conectar el catálogo público.

#### 4.4 ¿El precio se publica en la página web o se muestra "A consultar"? · `[AFECTA FASE 1]`

**Asumido en la demo:** se publica el precio cargado en la ficha. Si la política
comercial es "A consultar", indicarlo para que el sitio oculte el número.

#### 4.5 ¿Hace falta que el visitante pueda reservar online desde la página pública? · `[PUEDE ESPERAR]`

**Asumido en la demo:** no. El contacto sigue siendo por WhatsApp, como en el sitio
actual. Una reserva online con seña es un desarrollo mayor.

## 5. Flujo de trabajo y reglas de negocio

Preguntas sobre cómo se trabaja hoy en la concesionaria, para que el sistema se adapte a
la operación real y no al revés.

#### 5.1 ¿Quién marca una unidad como "Vendida" y qué pasa con esa ficha después? · `[AFECTA FASE 1]`

**Asumido en la demo:** el administrador cambia el estado en la grilla y la ficha **queda
guardada** en el stock (visible solo en el panel, no en la página pública). No se borra
ni se archiva en otro lugar.

#### 5.2 ¿Hace falta imprimir una ficha del vehículo o algún reporte? · `[PUEDE ESPERAR]`

**Asumido en la demo:** no. La demo no tiene impresión ni exportación de reportes.

#### 5.3 ¿Se usa hoy una planilla Excel (u otro sistema) que haya que importar? · `[AFECTA FASE 1]`

**Asumido en la demo:** no hay importación. La carga inicial sería a mano o con el pegado
masivo de la Fase 2; el import/export de Excel es Fase 5. Si existe una planilla actual,
enviarla para evaluarla.

#### 5.4 ¿Cuántos vehículos se cargan por mes y cuántos hay en total por sucursal? · `[AFECTA FASE 1]`

**Asumido en la demo:** un volumen de hasta ~1000 fichas, que la grilla maneja con
paginación local (10/25/50/100 filas). Si el stock real fuera mucho mayor, la paginación
pasa a hacerse del lado del servidor.

#### 5.5 ¿Hace falta historial de cambios (quién modificó qué y cuándo)? ¿Quién lo auditaría? · `[PUEDE ESPERAR]`

**Asumido en la demo:** no hay historial. Cada ficha muestra únicamente la fecha y hora
en la columna "Actualizado".

## 6. Operación y despliegue

La versión real se desplegaría en Vercel (panel) y Supabase (datos), según el supuesto
S11. Estas definiciones son organizativas, no técnicas.

#### 6.1 ¿Quién administra las cuentas de Supabase y de Vercel (titularidad, facturación)? · `[AFECTA FASE 1]`

**Asumido en la demo:** las cuentas se crean a nombre del cliente y el equipo técnico las
configura. Sin esta definición no se puede desplegar la versión real.

#### 6.2 ¿Qué dominio usará el panel (por ejemplo, `admin.tudominio.com`)? · `[AFECTA FASE 1]`

**Asumido en la demo:** un subdominio del dominio comercial de Eskina. En la demo el
panel corre en un entorno local de pruebas.

#### 6.3 ¿Quién crea las cuentas y resetea las contraseñas cuando alguien se olvida? · `[PUEDE ESPERAR]`

**Asumido en la demo:** el responsable técnico, desde el panel de Supabase. En la versión
definitiva se evaluará incluir la recuperación desde el propio login.

#### 6.4 ¿Hace falta soporte técnico continuo después del lanzamiento? ¿Por cuánto tiempo? · `[PUEDE ESPERAR]`

**Asumido en la demo:** no se definió. Conviene acordar alcance: horas mensuales, canal
de contacto y tiempos de respuesta.

#### 6.5 ¿Hace falta capacitar al equipo que usará el panel? · `[PUEDE ESPERAR]`

**Asumido en la demo:** la sesión de demostración más la guía
[`docs/demo-guide.md`](demo-guide.md) alcanzan para un solo usuario. Si lo usarán varias
personas, planificar una capacitación corta.

## 7. Datos y migración inicial

Antes de usar el sistema en serio hay que cargar el stock real.

#### 7.1 ¿De dónde salen los datos reales: Excel, sistema actual o carga manual? · `[AFECTA FASE 1]`

**Asumido en la demo:** carga manual desde el panel (ficha por ficha con el formulario "Nuevo vehículo").
Si existe un Excel o un sistema anterior, la migración se planifica aparte (ver 5.3).

#### 7.2 ¿Quién limpia y valida los datos antes de la carga inicial? · `[AFECTA FASE 1]`

**Asumido en la demo:** el cliente valida la información comercial y el equipo técnico
ejecuta la carga. La base ya aplica reglas básicas: no acepta precios ni kilómetros
negativos, años fuera de rango ni VIN duplicados.

#### 7.3 ¿Hace falta conservar el histórico de ventas de los últimos años? · `[PUEDE ESPERAR]`

**Asumido en la demo:** no. El sistema arranca con el stock actual; las ventas pasadas
quedan donde estén hoy. Si se quieren cargar como fichas "Vendido", indicarlo para
dimensionar la migración.

---

## Después de responder

Con las confirmaciones y correcciones de este documento se ajusta el alcance de la
**Fase 1** (ver [`docs/roadmap.md`](roadmap.md)), que en principio incluye: conectar la
página pública a la base de datos (el catálogo ya está desarrollado; falta configurar las
credenciales y el contenido), agregar los campos que se definan en 3.1 y desplegar el
panel y el sitio en Vercel + Supabase. Las preguntas `[PUEDE ESPERAR]` se revisan en las
fases siguientes sin frenar el avance.
