# ARCHITECTURE

## Backend

- BaaS con Supabase (PostgreSQL + Supabase Auth)
- La autenticación se hará con tokens JWT generados por Supabase Auth. El cliente los envía en cada petición y las políticas RLS obtienen el usuario con `auth.uid()`
- El control de acceso se hace con políticas RLS en la base de datos
- El frontend accederá al backend a través de una capa de servicios en JavaScript, sin usar directamente la API de Supabase

## Frontend

- Vue 3 con Vite, en la carpeta /frontend-vue del mismo repositorio
- Pinia para el estado compartido, Vue Router para la navegación y PrimeVue (tema Aura) como biblioteca de componentes
- Tests con Vitest, Vue Test Utils y jsdom; los servicios se sustituyen por mocks, así que no necesitan el backend
- Recorrido completo con el backend real en frontend-vue/tests-real (`npm run test:real`): monta la aplicación sin mocks y la usa con el organizador de prueba

### Acceso al backend

- El frontend usa directamente la capa de servicios de la práctica 1 (src/services), con el alias `@backend` de vite.config.js (por ejemplo, `@backend/services/eventos.js`). En la iteración 05 se copiaban en frontend-vue/src/services; en la 06 se dejó de copiar porque el frontend está en el mismo repositorio y con las copias cada cambio había que hacerlo dos veces.
- src/supabaseClient.js lo comparten el backend y el frontend: lee las variables de import.meta.env (VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY) en el navegador y de process.env (SUPABASE_URL y SUPABASE_ANON_KEY) en Node. Ya no importa dotenv: en los tests del backend el .env se carga con setupFiles y en el script de usuarios de prueba con `node --env-file=.env`.
- vite.config.js permite servir ../src (`server.fs.allow`) y usa la copia de @supabase/supabase-js de frontend-vue (`resolve.dedupe`).
- Los componentes y los stores solo usan los servicios, nunca Supabase directamente.
- login distingue las credenciales incorrectas ("Email o contraseña incorrectos") de un fallo de conexión ("No se ha podido conectar con el servidor").
- validacion.js tiene validarLogin, validarFormularioEvento, validarFormularioBusqueda y validarFormularioPropuesta para los formularios: devuelven los errores por campo en vez de lanzar una excepción, para mostrarlos debajo de cada campo. validarFormularioEvento tiene las mismas reglas que validarEvento; al editar, si la fecha no cambia no se exige que sea futura.
- Al editar un evento solo se envían los campos que han cambiado, para poder cambiar el estado de un evento que ya ha pasado sin que el backend vuelva a validar su fecha.

### Estado compartido

- Store `sesion` (stores/sesion.js): usuario de Supabase Auth y su perfil (nombre y rol). Getters haySesion y rolTexto. Acciones cargarSesion, login y logout.
- Store `eventos` (stores/eventos.js): eventos de la página cargada, total, página, tamaño (10), si se está cargando y el error. Getter totalPaginas. La acción cargarPagina(pagina, filtros) llama a buscarEventos, que filtra y pagina en el servidor, y guarda los filtros de la búsqueda cargada (getter hayFiltros). Las fechas se envían como el principio del día "desde" y el final del día "hasta"; si llegan respuestas desordenadas, solo se guarda la de la última petición.
  - También guarda el evento del detalle (evento, cargandoEvento y errorEvento) y tiene las acciones cargarEvento, crearEvento, modificarEvento y eliminarEvento. Al modificar se actualiza el evento del detalle; el listado no se toca, porque se vuelve a pedir al entrar en /eventos.
  - Las propuestas del detalle son las de evento.propuestas, que obtenerEvento devuelve ya filtradas por RLS (el organizador del evento ve todas, un DJ solo la suya). Las acciones enviarPropuesta y retirarPropuesta llaman a propuestas.js y añaden o quitan la propuesta de esa lista, sin volver a pedir el evento.
- Store `sesion` tiene también los getters esOrganizador y esDj, que usan el listado, el detalle y el router.
- Supabase guarda la sesión en localStorage. main.js espera a cargarSesion antes de montar la aplicación, para que al recargar no se vea un momento la interfaz de "sin sesión".
- El estado de los formularios (campos, errores, si se está enviando) se queda en cada vista.

### Rutas

- / → InicioView
- /login → LoginView. Si ya hay sesión, el guard beforeEnter lleva a /.
- /eventos → EventosView, pública. La página va en la query (?pagina=2): la vista la lee de la URL y carga esa página cada vez que cambia, así que funcionan los enlaces directos y atrás/adelante. Si no es un entero mayor que 0, se usa la 1.
  - Los filtros de búsqueda también van en la query (?ciudad=Alicante&genero=techno&desde=2027-01-01&hasta=2027-01-31), con las fechas en aaaa-mm-dd. Los que no son válidos se ignoran (utils/busqueda.js). Una búsqueda nueva empieza en la página 1 y los botones de página mantienen los filtros.
- /eventos/nuevo → NuevoEventoView. Guard: sin sesión va a /login y si no es organizador va a /eventos. Va antes que /eventos/:id.
- /eventos/:id → DetalleEventoView, pública
- /eventos/:id/editar → EditarEventoView. Guard: sin sesión va a /login; carga el evento y, si no es del usuario, va al detalle.
- Los guards solo ocultan la interfaz: los permisos los vuelve a comprobar RLS en el backend.

### Componentes

- App.vue: CabeceraApp encima del RouterView
- CabeceraApp: enlace "Eventos"; nombre, rol y "Cerrar sesión" con sesión; "Iniciar sesión" sin ella
- LoginView: formulario de login con validación, botón cargando durante el envío y mensaje de error
- EventosView: listado de eventos con sus estados (cargando, error con "Reintentar", listado vacío y página que no existe)
- TarjetaEvento: título, fecha, ciudad, género y estado de un evento
- PaginacionEventos: botones "Anterior" y "Siguiente", página actual, total de páginas y total de eventos
- BusquedaEventos: formulario de búsqueda (ciudad, género, desde y hasta) relleno con los filtros de la URL. Emite los filtros no vacíos y EventosView los pone en la URL. Si una búsqueda no tiene resultados, EventosView muestra "No hay eventos que coincidan con la búsqueda" con "Quitar filtros".
- TarjetaEvento es un enlace al detalle; EventosView tiene el botón "Nuevo evento" para los organizadores
- DetalleEventoView: datos del evento, "Evento no encontrado", y "Editar" y "Eliminar" solo para su organizador. Eliminar pide confirmación con ConfirmDialog (ConfirmationService registrado en main.js). Muestra PropuestasEvento solo al organizador del evento y a los DJs.
- PropuestasEvento: lista de propuestas (precio, duración, descripción y fecha de envío), "Todavía no hay propuestas" para el organizador, el formulario para un DJ sin propuesta en un evento abierto, "Este evento ya no acepta propuestas" si no está abierto, y "Retirar" en la propuesta del DJ, con el mismo ConfirmDialog del detalle.
- FormularioPropuesta: precio, duración y descripción, con los errores por campo y el botón cargando
- FormularioEvento: formulario común a crear y editar, con la validación y los errores por campo. Emite "guardar" con los datos; el campo de estado solo sale al editar.
- NuevoEventoView y EditarEventoView: usan FormularioEvento, llaman al store y muestran el error del backend si falla

## Frontend móvil (Ionic)

- App con aspecto de app móvil en la carpeta /frontend-ionic: Ionic para Vue (en JavaScript) con Vite. Es un proyecto nuevo y distinto de frontend-vue. Las iteraciones están en docs/iteraciones-prac5.
- Router de Ionic (`@ionic/vue-router`), Pinia, y tests con Vitest y Vue Test Utils con los servicios sustituidos por mocks.
- Usa la misma capa de servicios que frontend-vue, con el alias `@backend` y el src/supabaseClient.js compartido (variables en frontend-ionic/.env). Los componentes no usan Supabase directamente.

### Rutas

- Las pantallas privadas son hijas de TabsPage (`ion-tabs`), que pone la barra de tabs "Eventos" y "Propuestas". Cada tab tiene su propia pila de pantallas: al cambiar de tab se conserva la pantalla en la que se estaba, y el botón atrás solo vuelve por la pila del tab activo. El login queda fuera, sin tabs.
- /login → LoginPage. Con sesión redirige a /eventos.
- /eventos → EventosPage, privada (`meta.privada`): sin sesión redirige a /login.
- /eventos/nuevo → NuevoEventoPage. Solo organizadores (`meta.soloOrganizador`): con otro rol redirige a /eventos. Va antes que /eventos/:id.
- /eventos/:id → DetalleEventoPage, privada.
- /eventos/:id/editar → EditarEventoPage, privada. Si el evento no existe o no es del usuario, la pantalla lleva al detalle (el router no lo sabe sin cargarlo).
- /propuestas → PropuestasPage, privada. Un DJ ve las propuestas que ha enviado y un organizador las que han recibido sus eventos (lo decide RLS).
- /propuestas/nueva → NuevaPropuestaPage. Solo DJ (`meta.soloDj`): con otro rol redirige a /propuestas.
- / redirige a /eventos y cualquier otra ruta redirige a /.
- Al hacer login, logout y crear un evento se navega con `replace` para que el botón atrás no vuelva a pantallas que ya no tienen sentido (Ionic mantiene la pila de pantallas en memoria).
- main.js carga la sesión antes de instalar el router, con un tiempo máximo de 8 segundos. Si falla, LoginPage muestra el error en un toast.

### Estado compartido

- Store `sesion`: copia del de frontend-vue.
- Store `eventos`: a diferencia del de Vue, acumula los eventos de las páginas cargadas (scroll infinito) con las acciones `cargarPrimera`, `cargarMas` y `actualizar`. Un contador de peticiones hace que, si las respuestas llegan desordenadas, solo valga la última. También guarda el evento del detalle (`cargarEvento`) y tiene `crearEvento`, `modificarEvento` y `eliminarEvento`.
- Store `propuestas`: el listado de propuestas (`cargar`, `actualizar`), los nombres de los DJ para el organizador, `enviarPropuesta`, `retirarPropuesta` y `cargarEventosDisponibles` (eventos abiertos, futuros y sin propuesta del DJ, para el selector). Usa `listarMisPropuestas`, un servicio nuevo en la capa de servicios.

### Coherencia entre pantallas

- Ionic mantiene el listado en la pila al abrir el detalle y no lo vuelve a montar al volver. Así, si no se ha hecho ningún cambio, el listado se queda con sus páginas y su posición.
- Al crear, modificar o eliminar un evento, el store activa `listadoDesactualizado`. EventosPage lo comprueba en `onIonViewWillEnter` y, si está activo, carga otra vez desde la primera página.
- Con los tabs, las pantallas de cada tab siguen montadas al cambiar de uno a otro. Por eso el listado de propuestas funciona igual que el de eventos (se carga en `onMounted` y se vuelve a cargar al mostrarse solo si `desactualizado`). El store `propuestas` tiene además un contador `cambios`, que sube al enviar o retirar una propuesta: el detalle de un evento, que puede estar abierto en el otro tab, lo compara en `onIonViewWillEnter` con el valor que vio al cargarse y, si ha cambiado, vuelve a cargar el evento con sus propuestas.
- Al cerrar sesión se vacía el store `propuestas`, para que el siguiente usuario no vea nada del anterior.
- El detalle se carga en `onMounted` (se crea cada vez que se abre un evento). Al volver de editar sigue montado y muestra el evento que `modificarEvento` ya ha actualizado en el store.

### Componentes

- EventosPage: `ion-refresher` (pull to refresh) e `ion-infinite-scroll`, que solo se muestra mientras hay más eventos y no hay error (con `disabled`, Ionic deja de lanzar el evento si se desactiva mientras carga). Si los eventos cargados no llenan la pantalla, pide más hasta llenarla. Botón flotante "+" para organizadores.
- FormularioEvento: formulario común a crear y editar. Su lógica (validación con `validarFormularioEvento`, datos limpios, solo los campos cambiados al editar y detección de cambios) está en composables/useFormularioEvento.js, sin Ionic para poder probarla.
- useDescartarCambios: guarda del router que pregunta con un alert antes de salir de un formulario con cambios sin guardar. Vale también para el botón atrás del sistema y el del navegador. El gesto de volver de iOS no se ha probado.
- PropuestasPage, ItemPropuesta y PropuestasEvento (sección del detalle de un evento). NuevaPropuestaPage usa FormularioPropuesta, con su lógica en composables/useFormularioPropuesta.js, y la misma guarda de descartar cambios que los eventos.
- utils/avisos.js: toasts de error y de éxito y `confirmar` (alert de dos botones). utils/errores.js cambia los fallos de red por un mensaje fijo.

### PWA

- `vite-plugin-pwa` (vite.config.js) genera el manifest y el service worker con `autoUpdate`: la versión nueva se descarga sola y se usa la siguiente vez que se abre la app. Desde la it17 el service worker es propio (`src/sw.js`, estrategia `injectManifest`): precaché de los archivos del build (sin los chunks de `plugin-legacy`), sin `runtimeCaching` (las peticiones a Supabase siempre van a la red) y una ruta de navegación al `index.html` para que las rutas de la app abran sin conexión.
- Los iconos se generan desde public/icon.svg con `npm run generar-iconos` (pwa-assets.config.js) y están en el repositorio.
- `useConexion` (`navigator.onLine` y los eventos online y offline) y `AvisoSinConexion`, la franja de aviso de App.vue. El aviso ocupa su sitio: `ion-router-outlet` pasa de `absolute` a `relative` con `flex: 1`, y con el aviso visible las cabeceras no repiten la zona segura de arriba, porque el aviso ya la respeta.
- Despliegue: netlify.toml en la raíz (base frontend-ionic, todas las rutas al index.html) y las variables VITE_SUPABASE_* en el panel del hosting.

### App Android (Capacitor)

- capacitor.config.json (appId `es.ua.cuebooking`, webDir `dist`). La carpeta android/ no está en el repositorio: se genera con `npx cap add android` y `npm run android:preparar`, que hace el build, `cap sync`, añade los permisos de ubicación con scripts/android-permisos.js (el plugin no los declara) y genera los iconos desde assets/.
- El service worker solo se registra en la web: main.js llama a `registerSW` si `Capacitor.isNativePlatform()` es falso (`injectRegister: false` en vite.config.js).
- Ubicación: utils/ciudad.js pide la ciudad a BigDataCloud con las coordenadas redondeadas a 2 decimales, y composables/useUbicacion.js usa el plugin Geolocation. En la app nativa comprueba y pide el permiso, y pide la posición aproximada (4 s) y, si no llega, el GPS (6 s). En el navegador usa la geolocalización del navegador. El botón de FormularioEvento solo rellena la ciudad; el formulario no depende de él.

### Notificaciones push

- Evento: se inserta una fila en `propuestas`. Un Database Webhook (o el trigger equivalente con `pg_net`) llama a la Edge Function `supabase/functions/notificar-propuesta`, que comprueba la cabecera `x-webhook-secret`, busca el evento, su organizador y el nombre del DJ, y envía un Web Push (clave VAPID) a las suscripciones del organizador. Si el servicio push responde 404 o 410, borra esa suscripción.
- Tabla `push_suscripciones` (migración 20261221_04) con RLS por usuario. `guardar_suscripcion` es una función `security definer` que hace el `upsert` por `endpoint`: así una suscripción pasa al usuario que inicia sesión en el dispositivo, cosa que RLS no permite con un `upsert` normal. Servicio `src/services/suscripciones.js`.
- `src/sw-push.js` (manejo de `push` y `notificationclick`, aparte del service worker para poder probarlo) y `composables/usePush.js` (soporte, permiso, suscribir y borrar). `AvisosPush.vue` es el interruptor de Propuestas, solo para el organizador. El permiso se pide al activarlo, no al abrir la app.
- `useCerrarSesion` llama a `quitarSuscripcion()` antes de cerrar la sesión: borra la suscripción de la base de datos y del navegador, y no impide salir si falla.
- Solo en la PWA: la app de Capacitor no usa push (necesitaría Firebase), y el interruptor no sale si el navegador no tiene Push API.

## Frontend parcial en React

- Proyecto aparte en /frontend-react (React con Vite), con listado paginado y borrado de eventos, y login y logout.
- Usa la misma capa de servicios (alias `@backend` en vite.config.js, con `server.fs.allow` y `resolve.dedupe`, como en Vue).
- Estado: la sesión en un Context de React (SesionContext.jsx, con SesionProvider y useSesion); el listado, con useState en ListadoEventos.
- Componentes: Cabecera (usuario y "Cerrar sesión", o Login), Login, ListadoEventos (página, carga, error, vacío, paginación y borrado) y TarjetaEvento ("Eliminar" solo para su organizador, con window.confirm).
- Tests con Vitest y Testing Library en frontend-react/tests, con los servicios sustituidos por mocks.
- Las diferencias con Vue en componentes y estado están en frontend-react/README.md.

## Tablas

### perfiles

Campos:
- id (el mismo que el usuario de Supabase Auth)
- nombre
- rol (organizador o dj)
- ciudad
- bio
- creado_en

### eventos

Campos:
- id
- organizador_id
- titulo
- descripcion
- fecha
- ciudad
- lugar
- genero (techno, house, reggaeton, pop, rock, comercial u otro)
- presupuesto
- estado (abierto, cerrado o completado)
- creado_en

### propuestas

Campos:
- id
- evento_id
- dj_id
- precio
- duracion_minutos
- descripcion
- estado (por ahora solo pendiente; aceptar o rechazar propuestas está fuera de alcance)
- creado_en

Un DJ solo puede enviar una propuesta a cada evento. Si se borra el evento, se borran sus propuestas.

## Capa de servicios

- auth.js: registrar, login, logout, usuarioActual
- perfiles.js: obtenerPerfil, editarPerfil, listarDJs
- eventos.js: crearEvento, buscarEventos, obtenerEvento (devuelve el evento con sus propuestas), modificarEvento, eliminarEvento
- propuestas.js: enviarPropuesta, listarPropuestas, retirarPropuesta
- validacion.js: validación de los datos antes de enviarlos a Supabase (registro, perfil, eventos, búsqueda y propuestas)

## Estructura de carpetas

- src/services: capa de servicios (acceso al backend)
- src/supabaseClient.js: cliente de Supabase, compartido por el backend (process.env) y el frontend (import.meta.env)
- supabase/migrations: scripts SQL de tablas, triggers y políticas RLS
- tests: pruebas automatizadas con Vitest
- scripts/crear-usuarios-prueba.js: crea los usuarios de prueba fijos
- scripts/crear-eventos-ejemplo.js: crea 25 eventos de ejemplo para probar el listado paginado
- frontend-react: frontend parcial en React (listado y borrado)
- frontend-ionic: app móvil con Ionic para Vue
  - src/pages: pantallas (con `ion-page`)
  - src/components: componentes (ItemEvento)
  - src/composables, src/utils y src/stores: lógica de los formularios, utilidades y stores de Pinia
  - src/router: rutas y guarda de sesión
  - tests/unit: tests del frontend (con mocks)
- frontend-vue: frontend en Vue
  - src/utils: funciones de formato y de los filtros de búsqueda
  - src/stores: stores de Pinia
  - src/router: rutas
  - src/views y src/components: vistas y componentes
  - tests: tests del frontend (con mocks)
  - tests-real: recorrido completo con el backend real
