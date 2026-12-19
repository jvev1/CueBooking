# Iteración 12 - Listado de eventos en móvil

## SPEC

### Objetivo

Cambiar la pantalla provisional de eventos por un listado pensado para móvil: los eventos se cargan de 10 en 10 al llegar al final de la lista, el listado se actualiza tirando hacia abajo y la app indica qué pasa mientras carga, cuando no hay eventos y cuando falla una carga, también la de una página adicional.

### Requisitos

- La pantalla /eventos muestra los eventos ordenados por fecha, del más próximo al más lejano. Los ve cualquier usuario con sesión, sea organizador o DJ.
- Se mantiene la cabecera de la iteración 11 (título "Eventos" y botón de cerrar sesión) y debajo la línea con el nombre y el rol. Se quita el texto "Aquí irá el listado de eventos".
- De cada evento se muestra, en un elemento de la lista:
  - título
  - fecha y hora, en formato dd/mm/aaaa hh:mm
  - ciudad
  - género musical (si tiene)
  - estado (Abierto, Cerrado o Completado), con un color distinto para cada uno
- Al entrar en la pantalla se cargan los 10 primeros eventos. Mientras se cargan, se muestra un indicador de carga en el centro en lugar de la lista.
- Si no hay ningún evento, sale el mensaje "Todavía no hay eventos publicados".
- Si falla la carga, sale el mensaje "No se han podido cargar los eventos" y un botón "Reintentar" que vuelve a pedir los 10 primeros. Este mensaje es distinto del de listado vacío.
- Al acercarse al final de la lista se cargan solos los 10 siguientes y se añaden debajo, sin mover lo que ya se ve. Mientras se cargan, sale un indicador de carga al final de la lista.
- Si al cargar una página llega un evento que ya estaba en la lista, no se añade otra vez.
- Cuando ya se han cargado todos los eventos no se piden más y al final de la lista sale el texto "No hay más eventos". Si hay menos de 10 eventos, sale ese texto directamente, sin indicador de carga.
- Si falla la carga de una página adicional, los eventos ya cargados se mantienen y al final de la lista sale "No se han podido cargar más eventos" con un botón "Reintentar" que vuelve a pedir esa misma página. Hasta que se pulse, no se vuelve a intentar.
- Al tirar de la lista hacia abajo desde arriba, se actualiza el listado:
  - se vuelven a cargar los 10 primeros eventos y sustituyen a los que había, y se puede volver a cargar más hasta el final
  - mientras se actualiza se ve el indicador de actualización, que desaparece al terminar
  - si falla y ya había eventos, se mantienen y sale un toast "No se ha podido actualizar el listado"
  - si falla y no había eventos, se muestra el mensaje de error de la carga inicial
  - si el listado estaba vacío o con error, al actualizar puede pasar a mostrar los eventos
  - si se actualiza mientras se carga una página adicional, se descarta el resultado de esa carga
- Al tocar un evento se abre /eventos/:id, con el botón atrás en la cabecera. En esta iteración es una pantalla mínima con el título "Detalle del evento" y el texto "Aquí irá el detalle del evento". El detalle real se hace en la iteración 13.
- Al volver atrás desde el detalle, el listado está como se dejó: con las mismas páginas cargadas y en la misma posición, sin volver a cargarse.
- /eventos/:id solo se abre con sesión. Sin sesión redirige al login, igual que /eventos.

### Requisitos técnicos

- Si llegan respuestas desordenadas (por ejemplo, al actualizar mientras se carga más), solo se guarda la de la última petición.
- Los eventos se piden al servidor página a página con buscarEventos de eventos.js, sin cambios. No se descargan todos para paginar en el cliente.
- El formato de fecha y de estado se reutiliza de frontend-vue (formato.js).
- El listado usa `ion-list`, `ion-infinite-scroll` y `ion-refresher` de Ionic.

### Fuera de alcance

- Detalle real de un evento, crear, editar y eliminar (iteración 13). El botón de crear evento tampoco aparece todavía.
- Búsqueda y filtros.
- Elegir cuántos eventos se cargan cada vez.

## PLAN

1. Datos de ejemplo: para probar el scroll infinito hacen falta más de 10 eventos, así que se crea scripts/crear-eventos-ejemplo.js (se ejecuta con `node --env-file=.env scripts/crear-eventos-ejemplo.js`). Inicia sesión con el organizador de prueba y crea 25 eventos con títulos "Evento de ejemplo 1" a "Evento de ejemplo 25", fechas futuras distintas, varias ciudades y géneros, y los tres estados. Antes de crearlos comprueba cuántos "Evento de ejemplo" existen, para no duplicarlos si se ejecuta otra vez.
2. Copiar `utils/formato.js` de frontend-vue a frontend-ionic/src/utils con `formatearFecha` y `nombreEstado`, y cambiar `severidadEstado` (colores de PrimeVue) por `colorEstado`, con los colores de Ionic: abierto `success`, cerrado `warning` y completado `medium`.
3. Store `eventos` (stores/eventos.js), nuevo pero basado en el de frontend-vue:
   - estado: `eventos`, `total`, `pagina` (última página cargada), `tamano` (10), `cargando` (carga inicial), `cargandoMas`, `refrescando`, `error` y `errorMas`
   - getter `hayMas`: `pagina * tamano < total`. Se usa esto y no el número de eventos cargados, porque los duplicados que se ignoran harían que no coincidiera.
   - `cargarPrimera()`: la carga inicial y el "Reintentar" del error. Vacía la lista, pone `cargando` y pide la página 1. Si falla, `error = 'No se han podido cargar los eventos'`.
   - `cargarMas()`: pide `pagina + 1` y añade los eventos cuyo id no esté ya en la lista. No hace nada si ya se está cargando algo o si no hay más. Si falla, `errorMas` y se mantiene lo cargado; al volver a llamarla (botón "Reintentar") se limpia `errorMas` y se pide la misma página.
   - `actualizar()`: pide la página 1 y, si va bien, sustituye la lista. Si falla y había eventos, los mantiene y devuelve `false` para que la pantalla muestre el toast. Si falla y no había, `error`.
   - un contador `ultimaPeticion`, como en frontend-vue: al empezar `cargarPrimera` o `actualizar` se incrementa, y la respuesta de una petición anterior se ignora. Así se descarta el resultado de `cargarMas` si se actualiza mientras carga, y `cargandoMas` vuelve a `false`.
4. Componente `components/ItemEvento.vue`: un `ion-item` con `router-link` a `/eventos/:id`, con el título, una línea con la fecha, la ciudad y el género (si lo tiene), y un `ion-badge` con el estado y su color.
5. `pages/EventosPage.vue`, con lo que ya tiene de la iteración 11 (cabecera y nombre y rol):
   - `onMounted` llama a `cargarPrimera`. Como el listado se queda en la pila al ir al detalle, no se vuelve a montar al volver. Al cerrar sesión y entrar otra vez, la página sí se monta de nuevo y se recarga.
   - `ion-refresher` (slot="fixed") con `@ionRefresh`: llama a `actualizar`, completa el refresher (`ev.target.complete()`) y, si devuelve `false`, muestra el toast "No se ha podido actualizar el listado".
   - estados en el contenido: `ion-spinner` centrado mientras `cargando`; mensaje y botón "Reintentar" si `error`; "Todavía no hay eventos publicados" si la carga termina sin eventos; y si hay eventos, el `ion-list` de `ItemEvento`.
   - `ion-infinite-scroll` (threshold "100px") después de la lista, con `@ionInfinite`: llama a `cargarMas` y completa el evento. Está desactivado (`disabled`) si no hay más o si hay `errorMas`, para que no reintente en bucle. Con `ion-infinite-scroll-content` para el indicador de carga.
   - al final de la lista: "No hay más eventos" si no hay más, o "No se han podido cargar más eventos" con el botón "Reintentar" si `errorMas`.
6. `pages/DetalleEventoPage.vue` provisional, con `ion-back-button` (defaultHref="/eventos") y el texto "Aquí irá el detalle del evento". Nueva ruta `/eventos/:id` en el router, con `meta.privada`.
7. Tests con Vitest (con los servicios simulados):
   - formato.spec.js, copiado de frontend-vue y con `colorEstado`
   - eventos.spec.js (store): carga inicial, listado vacío, error, cargar más (añade, sin duplicados, hasta el final, no pide más), fallo y reintento de una página adicional, actualizar (sustituye, fallo con y sin eventos) y respuestas desordenadas
   - router.spec.js: los casos de /eventos/:id con y sin sesión
8. Probar a mano en el navegador con el backend real y los 25 eventos de ejemplo: scroll hasta el final, pull to refresh, volver desde el detalle, y los fallos simulados (peticiones de eventos interceptadas desde la consola), como en la iteración 11.
9. Actualizar ARCHITECTURE.md (ruta nueva, store `eventos`, cómo se mantiene el listado al volver y los estados), el README (script de datos de ejemplo) y la tabla de reutilización.
