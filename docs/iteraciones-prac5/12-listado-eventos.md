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
   - al final de la lista: "No hay más eventos" si no hay más, o "No se han podido cargar más eventos" con el botón "Reintentar" si `errorMas`.
6. `pages/DetalleEventoPage.vue` provisional, con `ion-back-button` (defaultHref="/eventos") y el texto "Aquí irá el detalle del evento". Nueva ruta `/eventos/:id` en el router, con `meta.privada`.
7. Tests con Vitest (con los servicios simulados):
   - formato.spec.js, copiado de frontend-vue y con `colorEstado`
   - eventos.spec.js (store): carga inicial, listado vacío, error, cargar más (añade, sin duplicados, hasta el final, no pide más), fallo y reintento de una página adicional, actualizar (sustituye, fallo con y sin eventos) y respuestas desordenadas
   - router.spec.js: los casos de /eventos/:id con y sin sesión
8. Probar a mano en el navegador con el backend real y los 25 eventos de ejemplo: scroll hasta el final, pull to refresh, volver desde el detalle, y los fallos simulados (peticiones de eventos interceptadas desde la consola), como en la iteración 11.
9. Actualizar ARCHITECTURE.md (ruta nueva, store `eventos`, cómo se mantiene el listado al volver y los estados), el README (script de datos de ejemplo) y la tabla de reutilización.

## TEST_PLAN

| Caso | Resultado esperado | Resultado |
|---|---|---|
| Formatear una fecha | dd/mm/aaaa hh:mm | OK |
| Nombre de cada estado | Abierto, Cerrado y Completado | OK |
| Color de cada estado | Abierto en verde, Cerrado en amarillo y Completado en gris | OK |
| Carga inicial con eventos | Guarda los 10 primeros y el total, y no hay error | OK |
| Carga inicial sin eventos | La lista queda vacía y no hay error | OK |
| Falla la carga inicial | Error "No se han podido cargar los eventos" y la lista vacía | OK |
| Reintentar tras el error de la carga inicial | Vuelve a pedir la página 1 y quita el error | OK |
| Mientras se hace la carga inicial | `cargando` es verdadero hasta que responde | OK |
| Cargar más | Pide la página siguiente y añade los eventos al final | OK |
| Cargar más con un evento repetido | El evento que ya estaba no se añade otra vez | OK |
| Cargar más cuando ya están todos | No pide nada y `hayMas` es falso | OK |
| Cargar más mientras ya se está cargando | No hace una segunda petición | OK |
| Falla la carga de una página adicional | Mantiene los eventos cargados y activa `errorMas` | OK |
| Reintentar tras fallar una página adicional | Vuelve a pedir esa misma página, quita `errorMas` y añade los eventos | OK |
| Actualizar | Pide la página 1 y sustituye la lista | OK |
| Actualizar y después cargar más | Pide la página 2 y sigue desde ahí | OK |
| Falla la actualización con eventos en la lista | Los mantiene y devuelve `false` | OK |
| Falla la actualización sin eventos | Error "No se han podido cargar los eventos" | OK |
| Actualizar desde el listado vacío | Pasa a mostrar los eventos | OK |
| Actualizar mientras se carga una página adicional | Se descarta el resultado de la carga adicional y la lista queda con la página 1 | OK |
| Actualizar mientras se hace la carga inicial | El indicador de carga desaparece y se muestran los eventos | OK |
| Falla la actualización durante la carga inicial | El indicador de carga desaparece y sale el error de la carga inicial | OK |
| Respuestas desordenadas | Solo se guarda la de la última petición | OK |
| Ir a /eventos/:id sin sesión | Redirige a /login | OK |
| Ir a /eventos/:id con sesión | Se muestra el detalle | OK |
| Entrar en /eventos con eventos (navegador) | Indicador de carga y después 10 eventos con título, fecha, ciudad, género y estado | OK |
| Orden del listado (navegador) | De la fecha más próxima a la más lejana | OK |
| Evento sin género (navegador) | No muestra el género | OK |
| Bajar hasta el final de la lista (navegador) | Se cargan los 10 siguientes, sale el indicador de carga y no se mueve lo que se ve | OK |
| Bajar hasta el final del todo (navegador) | Carga las páginas que faltan y sale "No hay más eventos" | OK |
| Llegar al final sin más eventos (navegador) | No se piden más eventos | OK |
| Fallo al cargar una página adicional (navegador, con la petición interceptada desde la consola) | Se mantienen los eventos y sale "No se han podido cargar más eventos" con "Reintentar" | OK |
| Pulsar "Reintentar" con la red recuperada (navegador) | Se cargan los eventos que faltan y desaparece el mensaje | OK |
| Tirar de la lista hacia abajo (navegador) | Indicador de actualización y, al terminar, los 10 primeros eventos | OK |
| Actualizar estando al final de la lista (navegador) | La lista vuelve a los 10 primeros y se puede cargar más otra vez | OK |
| Fallo al actualizar con eventos en pantalla (navegador, con la petición interceptada) | Se mantienen y sale el toast "No se ha podido actualizar el listado" | OK |
| Fallo en la carga inicial (navegador, con la petición interceptada) | "No se han podido cargar los eventos" con "Reintentar", distinto del listado vacío | OK |
| Pulsar "Reintentar" en la carga inicial con la red recuperada (navegador) | Se muestran los eventos | OK |
| Actualizar mientras sale el indicador de la carga inicial (navegador, con las peticiones de eventos retrasadas 6 s y el evento del refresher lanzado desde la consola) | El indicador desaparece y se muestran los 10 eventos | OK |
| Ventana alta en la que 10 eventos no llenan la pantalla (navegador, simulada con el zoom de la página al 40 %) | Se cargan más páginas hasta que haya desplazamiento | OK |
| Listado sin eventos (navegador, con la petición interceptada para que no devuelva ninguno) | "Todavía no hay eventos publicados" | OK |
| Fallo de una página adicional, "Reintentar" y seguir bajando (navegador) | Tras reintentar, al bajar se siguen cargando páginas hasta "No hay más eventos" | OK |
| Llegar al final, actualizar y bajar otra vez (navegador) | La lista vuelve a los 10 primeros y al bajar se vuelven a cargar páginas | OK |
| Tocar un evento (navegador) | Abre /eventos/:id con el botón atrás en la cabecera | OK |
| Volver desde el detalle (navegador) | El listado conserva las páginas cargadas y la posición, sin cargar de nuevo | OK |
| Cerrar sesión y entrar con otro usuario (navegador) | El listado se carga otra vez desde la primera página | OK |
| Ver el listado como organizador y como DJ (navegador) | Los dos ven los mismos eventos | OK |
| Comprobar la sesión tras la iteración 11 (navegador) | Siguen funcionando el login, el logout y las redirecciones | OK |


## AI_LOG

### Herramienta usada

- Herramienta: Claude Code
- Modelo: Claude Opus 5.5
- Tipo: modelo en la nube

### Uso realizado
- ayuda con el documento de la iteración (PLAN y TEST_PLAN)
- ayuda con el código

### Prompt importante 1
Implementa el paso 5 del PLAN: EventosPage.vue con ion-refresher, ion-infinite-scroll y ion-list. Explícame cómo evitas que el scroll infinito reintente en bucle tras un fallo y cómo se rellena la pantalla si 10 eventos no la llenan.

### Decisión del estudiante:
Acepté la solución que propuso la IA para el scroll infinito, porque cubre los requisitos de la SPEC: se desactiva tras un fallo hasta pulsar "Reintentar" y se cargan más eventos si la lista no llena la pantalla.

### Correcciones manuales
- Probando el listado con el backend real, después de que fallara una página adicional y pulsar "Reintentar", el scroll infinito dejaba de cargar más páginas. Era porque desactivaba ion-infinite-scroll con la propiedad disabled mientras estaba cargando, y Ionic no vuelve a lanzar el evento al reactivarlo. En EventosPage.vue lo cambié por un v-if, para que el componente se cree de nuevo cuando hay más eventos y no hay error.
- Si se tiraba de la lista para actualizar mientras se hacía la carga inicial, el indicador de carga no desaparecía: la actualización descartaba la carga inicial (por el contador de peticiones del store) y nadie ponía cargando en falso. En eventos.js, actualizar() ahora pone cargando = false al terminar.

## COMMITS RELACIONADOS
06e9a2061cda6dc01006493f4f73ef4108863773 - spec it 12
5d09e053324f9bbc361414e2266f016e24c27d74 - plan it12
a4a000c7c360e1483a0b515566b8765c412f93f2 - test plan it12
8978757c0720a4cfd52882b916348e821088214a - eventos de ejemplo para el listado
478106bf2da310a15a9991a27d796ecefe43f500 - store de eventos y formato
3a501fe908b6609af88b2a92e77ccfd4a95cb29b - listado de eventos con scroll infinito y pull to refresh
18b861ed663cbd1182a21a661e318709bbea4cf7 - indicador de carga al actualizar durante la carga inicial
