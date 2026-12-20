# Iteración 14 - Tabs y propuestas

## SPEC

### Objetivo

Añadir una segunda sección a la app, las propuestas, con navegación por tabs. Un DJ puede ver las propuestas que ha enviado, enviar una nueva y retirarla. Un organizador ve las propuestas que han recibido sus eventos. Cada tab tiene su propia navegación y el botón atrás tiene que ser coherente dentro de cada una.

### Requisitos

- La app tiene una barra de tabs abajo con dos tabs, "Eventos" y "Propuestas", cada una con su icono. Se ve en todas las pantallas menos en el login.
- El tab "Eventos" tiene lo que ya había (listado, detalle, crear y editar). Sus rutas no cambian.
- Cada tab tiene su propia pila de pantallas. Si se está en el detalle de un evento, se cambia a "Propuestas" y se vuelve a "Eventos", se sigue en el detalle. Al pulsar el tab que ya está activo se vuelve a su primera pantalla. El botón atrás solo vuelve por la pila del tab en el que se está.
- La pantalla del tab "Propuestas" (/propuestas) depende del rol:
  - un DJ ve "Mis propuestas": las que ha enviado, de la más reciente a la más antigua. Cada una muestra el título del evento, su fecha y ciudad, el precio, la duración, la descripción si la tiene y el estado (Pendiente).
  - un organizador ve "Propuestas recibidas": las de sus eventos, con lo mismo y el nombre del DJ que la envió
- Mientras se carga hay un indicador de carga. Si falla sale "No se han podido cargar las propuestas" con un botón "Reintentar". Si no hay ninguna sale "Todavía no has enviado ninguna propuesta" (DJ) o "Todavía no has recibido ninguna propuesta" (organizador). Se puede actualizar tirando de la lista hacia abajo; si falla, un toast "No se ha podido actualizar el listado" y se mantiene lo que había.
- Enviar una propuesta (solo DJs):
  - el tab tiene un botón flotante "+" que abre /propuestas/nueva
  - el formulario pide el evento, el precio, la duración en minutos y una descripción. El evento y el precio y la duración son obligatorios, y la descripción es opcional.
  - el evento se elige en un selector con los eventos abiertos y con fecha futura, a los que el DJ todavía no ha enviado una propuesta, con el título y la fecha. Si no hay ninguno, el formulario lo avisa ("No hay eventos abiertos a los que enviar una propuesta") y no se puede enviar.
  - el precio es un campo numérico con teclado decimal y la duración un campo numérico con teclado de números enteros. Intro pasa al siguiente campo.
  - se valida antes de enviar: el precio no puede estar vacío ni ser negativo y la duración tiene que ser un número entero entre 1 y 720. La descripción no puede pasar de 1000 caracteres. Los errores salen debajo de cada campo y no se llama al backend.
  - mientras se envía, el botón "Enviar propuesta" está desactivado y muestra un indicador de carga
  - si el backend devuelve un error, sale en un toast y se queda en el formulario con lo escrito
  - si va bien, sale un toast "Propuesta enviada" y se vuelve al listado de propuestas, que ya muestra la nueva
  - al salir con algo escrito, sea con el botón atrás de la cabecera o con el del sistema, pide confirmar con un alert "¿Descartar los cambios?", igual que en los eventos
- Retirar una propuesta (solo DJs): cada propuesta tiene un botón con icono de papelera. Abre un alert "¿Retirar la propuesta?" con el título del evento y los botones "Cancelar" y "Retirar". Al confirmar, el botón queda cargando, y si va bien sale el toast "Propuesta retirada" y desaparece de la lista. Si falla, sale el error en un toast y la propuesta sigue en la lista.
- El detalle de un evento muestra una sección "Propuestas", solo si el usuario es el organizador del evento (ve todas, con el nombre del DJ) o un DJ (ve solo la suya, si la tiene). Los demás no la ven. Si no hay propuestas que mostrar, sale "Todavía no hay propuestas".
- Permisos:
  - /propuestas/nueva solo se abre con un DJ. Un organizador que escriba esa ruta es llevado a /propuestas.
  - el botón "+" y los botones de retirar solo los ven los DJs, y solo en sus propuestas. Los permisos los sigue comprobando el backend.
- Coherencia entre pantallas:
  - al enviar o retirar una propuesta, el listado de propuestas se vuelve a cargar la próxima vez que se muestra
  - lo mismo en el detalle del evento: si se enviaron o retiraron propuestas mientras estaba abierto en el otro tab, al volver a mostrarse se vuelve a cargar y se ven las propuestas actualizadas
  - al cerrar sesión y entrar con otro usuario no se ve ninguna propuesta del anterior, ni mientras carga
  - si no se ha hecho ningún cambio, las pantallas se quedan como estaban

### Requisitos técnicos

- Las rutas de los tabs se definen como hijas de una página `TabsPage` con `ion-tabs`, `ion-router-outlet` y `ion-tab-bar`. Las rutas /eventos/... se mantienen.
- El formulario de la propuesta usa `validarFormularioPropuesta` de la capa de servicios, sin cambios, y la guarda de `useDescartarCambios` de la iteración 13.

### Fuera de alcance

- Aceptar o rechazar propuestas y editar una propuesta enviada.
- Enviar una propuesta desde el detalle de un evento.
- Paginación del listado de propuestas.
- Ver el perfil de un DJ.

## PLAN

1. Servicio nuevo `listarMisPropuestas()` en src/services/propuestas.js: pide las propuestas con los datos de su evento (`select('*, evento:eventos(id, titulo, fecha, ciudad, estado)')`), de la más reciente a la más antigua (`creado_en` descendente). Qué propuestas llegan lo decide RLS: las del DJ o las de los eventos del organizador. Con su test en tests/propuestas.test.js, como el resto de servicios (con el backend real, así que crea usuarios y eventos de prueba en Supabase: se ejecuta con `npm test` en la raíz solo si se da el visto bueno).
2. Copiar `formatearDuracion` de frontend-vue a utils/formato.js, con su test en formato.spec.js. Para el precio se usa `formatearPresupuesto`, que ya existe.
3. Store `propuestas` (stores/propuestas.js):
   - estado: `propuestas`, `cargado`, `cargando`, `refrescando`, `error`, `desactualizado`, `cambios` (un contador que sube al enviar o retirar) y `nombresDj` (id → nombre)
   - `cargar()`: vacía la lista, pone `cargando` y llama a `listarMisPropuestas`. Si falla, `error = 'No se han podido cargar las propuestas'`. Quita `desactualizado`. Vaciar la lista al empezar es lo que evita ver las propuestas del usuario anterior.
   - `actualizar()`: como el del listado de eventos: sustituye la lista y, si falla y había propuestas, las mantiene y devuelve `false`. Un contador de peticiones hace que solo valga la última respuesta.
   - `cargarNombresDj(ids)`: copiado de frontend-vue. Pide el perfil de los DJ que faltan, y si falla se sigue mostrando la propuesta sin nombre. Solo se llama si el usuario es organizador.
   - `enviarPropuesta(eventoId, datos)` y `retirarPropuesta(id)`: llaman al servicio, y si van bien suben `cambios` y marcan `desactualizado`. `retirarPropuesta` además quita la propuesta de la lista. Si fallan, lanzan el error para que la pantalla lo muestre.
   - `cargarEventosDisponibles()`: pide la primera página de 50 eventos con `buscarEventos`, y se queda con los abiertos, de fecha futura y que no estén ya en las propuestas del DJ (si no están cargadas, las carga antes). Devuelve la lista, y si falla lanza el error.
4. Composable `useFormularioPropuesta.js`, como `useFormularioEvento`: campos `eventoId`, `precio`, `duracion` y `descripcion`; `enviar()` valida con `validarFormularioPropuesta` (más "Elige un evento" si no hay evento) y devuelve `{ eventoId, datos }` o `null` si hay errores; el precio y la duración se pasan de texto a número (vacío es `null`); y `hayCambios` para el alert de descartar.
5. Pantallas y componentes nuevos:
   - `TabsPage.vue`: `ion-tabs` con `ion-router-outlet` y `ion-tab-bar` (slot bottom) con los tabs "Eventos" (`calendar-outline`, `href="/eventos"`) y "Propuestas" (`musical-notes-outline`, `href="/propuestas"`).
   - `ItemPropuesta.vue`: un `ion-item` con el título del evento, "fecha · ciudad", "precio · duración", la descripción si tiene, el nombre del DJ si se pasa (organizador), un `ion-badge` con el estado y, si se pasa `retirable`, el botón de papelera que emite `retirar`.
   - `PropuestasPage.vue`: cabecera con el título ("Mis propuestas" o "Propuestas recibidas"), el botón de cerrar sesión, `ion-refresher`, los estados (spinner, error con "Reintentar", vacío y lista), botón flotante "+" para DJs y el retirar con `confirmar` (alert "¿Retirar la propuesta?") y toasts. `onMounted` llama a `cargar` y `onIonViewWillEnter` vuelve a cargar si está `desactualizado`, como el listado de eventos.
   - `NuevaPropuestaPage.vue` con `FormularioPropuesta.vue`: `ion-select` con los eventos disponibles (título y fecha, carga con spinner, error con "Reintentar" y el aviso si no hay ninguno, y entonces no se puede enviar), `ion-input` de precio (`inputmode="decimal"`) y de duración (`inputmode="numeric"`), `ion-textarea` de descripción y el botón "Enviar propuesta" con indicador de carga. Al enviar bien, toast "Propuesta enviada" y vuelve atrás. Usa `useDescartarCambios` con `/propuestas` como ruta por defecto.
   - `PropuestasEvento.vue`: sección "Propuestas" del detalle del evento, con una lista de `ItemPropuesta` (sin retirar) y "Todavía no hay propuestas".
6. `composables/useCerrarSesion.js`: el cierre de sesión (con su toast fijo y la navegación con `replace`) que ahora está en EventosPage, para usarlo también en PropuestasPage.
7. `DetalleEventoPage.vue`: muestra `PropuestasEvento` si el usuario es el organizador del evento o un DJ. Guarda el valor de `cambios` del store `propuestas` al cargar el evento y en `onIonViewWillEnter` vuelve a cargarlo si ha cambiado, por si se enviaron o retiraron propuestas desde el otro tab.
8. Router (router/index.js): las rutas privadas pasan a ser hijas de una ruta `/` con `TabsPage`, y el login se queda fuera. Se mantienen los nombres y las rutas de eventos y se añaden `/propuestas` (privada) y `/propuestas/nueva`, con `meta.soloDj`. La guarda `guardaSesion` lleva a /propuestas a quien no sea DJ en una ruta `soloDj`.
9. Tests con Vitest (servicios simulados):
   - propuestas.spec.js (store): cargar (bien, vacío, error), vaciado al empezar, actualizar (sustituye, fallo con y sin propuestas, respuestas desordenadas), enviar y retirar (bien y con error, `cambios` y `desactualizado`), nombres de DJ y eventos disponibles (filtros de estado, fecha y propuestas ya enviadas)
   - useFormularioPropuesta.spec.js: errores de cada campo, conversión de números, datos devueltos y `hayCambios`
   - router.spec.js: `/propuestas` con los dos roles, `/propuestas/nueva` con DJ, organizador y sin sesión, y que las rutas de eventos siguen igual
10. Probar a mano en el navegador con el backend real, con el DJ y el organizador de prueba: cambiar de tab y volver, pilas independientes, enviar (con errores de validación y bien), ver la propuesta como organizador con el nombre del DJ, retirar (cancelando y confirmando), el detalle del evento en los dos roles y los fallos simulados con peticiones interceptadas. Las propuestas creadas se retiran al terminar.
