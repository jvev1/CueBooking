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

- App con aspecto de app móvil en la carpeta /frontend-ionic: Ionic para Vue (plantilla blank, en JavaScript) con Vite, creada con el CLI de Ionic. Es un proyecto nuevo y distinto de frontend-vue. Las iteraciones están en docs/iteraciones-prac5.
- Router de Ionic (`@ionic/vue-router`, con `ion-router-outlet`), Pinia para el estado compartido, y tests con Vitest y Vue Test Utils con los servicios sustituidos por mocks.
- Acceso al backend: igual que en Vue, con el alias `@backend` de vite.config.js (`server.fs.allow` y `resolve.dedupe`) y el src/supabaseClient.js compartido, que lee VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY de frontend-ionic/.env. Los componentes nunca usan Supabase directamente.

### Pantallas y navegación (iteración 11)

- /login → LoginPage. Solo sin sesión (con sesión redirige a /eventos). Sin cabecera ni botón atrás.
- /eventos → EventosPage. Privada (`meta.privada`): sin sesión redirige a /login. Muestra el listado de eventos (iteración 12), con el nombre y el rol del usuario y el botón de cerrar sesión en la cabecera.
- /eventos/:id → DetalleEventoPage, también privada. De momento es una pantalla provisional con el botón atrás (`ion-back-button`); el detalle real es de la iteración 13.
- / redirige a /eventos, y cualquier ruta que no existe redirige a /.
- La guarda `guardaSesion` (router/index.js) lee el store `sesion`. Al hacer login y logout se navega con `useIonRouter().navigate(ruta, 'root', 'replace')`: Ionic conserva en memoria la pila de pantallas, y si no se reemplazaran, el botón atrás volvería al login con la sesión iniciada o al listado después de cerrarla.
- main.js carga la sesión antes de instalar el router (la guarda de la primera navegación necesita saberlo) con un tiempo máximo de 8 segundos (utils/cargarSesion.js). Si falla o se agota, el error se guarda en utils/errorInicial.js y LoginPage lo muestra en un toast.

### Listado de eventos (iteración 12)

- Store `eventos` (stores/eventos.js): a diferencia del de frontend-vue, que guarda una sola página, acumula los eventos de las páginas cargadas. Estado: eventos, total, última página cargada, `cargado`, y los estados `cargando` (carga inicial), `cargandoMas` y `refrescando`, con `error` y `errorMas`. Getter `hayMas` (`pagina * tamano < total`). Acciones `cargarPrimera`, `cargarMas` y `actualizar`.
- Los eventos se piden con buscarEventos (el mismo servicio que usa Vue), de 10 en 10. `cargarMas` no añade los eventos que ya están en la lista, porque si se crea un evento entre dos cargas las páginas se desplazan y alguno podría repetirse.
- Un contador `ultimaPeticion` hace que, si llegan respuestas desordenadas (por ejemplo, al actualizar mientras se carga otra página), solo se guarde la de la última petición.
- EventosPage usa `ion-refresher` (pull to refresh, que llama a `actualizar`) e `ion-infinite-scroll` (que llama a `cargarMas`), que solo se muestra (`v-if`) cuando hay más eventos y no hay `errorMas`, para que no reintente en bucle: el fallo de una página adicional se muestra al final de la lista con "Reintentar". No se usa la propiedad `disabled` porque, si se desactiva mientras carga, el componente no vuelve a lanzar el evento al reactivarlo.
- El scroll infinito de Ionic solo salta al desplazarse. Si los eventos cargados no llenan la pantalla (un móvil alto) no habría desplazamiento, así que la página comprueba el tamaño del `ion-content` tras cada carga y pide más páginas hasta llenarla.
- Coherencia entre pantallas: Ionic mantiene el listado en la pila al abrir el detalle y no lo vuelve a montar al volver, así que se conservan las páginas cargadas y la posición. Por eso el listado se carga en `onMounted` y no en `onIonViewWillEnter`. Al cerrar sesión y entrar otra vez, la página se monta de nuevo y se recarga desde la primera página.

### Componentes y utilidades

- LoginPage: `ion-input` de email (teclado de email) y de contraseña (con el botón para mostrarla), errores debajo de cada campo y botón con indicador de carga. Intro pasa del email a la contraseña y envía desde la contraseña.
- composables/useFormularioLogin.js: estado del formulario (campos, errores, enviando) y la lógica de validar y enviar, sin etiquetas de Ionic para poder probarla sola. Usa `validarLogin` del backend y revalida un campo al escribir solo si ya tenía un error.
- utils/avisos.js: toast de error común (abajo, rojo).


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
