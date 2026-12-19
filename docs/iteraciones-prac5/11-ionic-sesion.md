# Iteración 11 - Proyecto Ionic y sesión

## SPEC

### Objetivo

Crear el proyecto de la app móvil con Ionic para Vue, conectarlo al backend de Supabase y permitir iniciar y cerrar la sesión con una navegación de app móvil: sin sesión solo se ve el login, las pantallas privadas no se abren sin sesión y el botón atrás no lleva a pantallas a las que ya no se debería volver.

### Requisitos

- Dos pantallas:
  - Login (/login): solo accesible sin sesión.
  - Eventos (/eventos): solo accesible con sesión. En esta iteración es una pantalla mínima con el título "Eventos" y el texto "Aquí irá el listado de eventos". El listado real se hace en la iteración 12.
- La pantalla de login es la inicial si no hay sesión. Solo tiene el título de la app y el formulario, sin cabecera de navegación ni botón atrás.
- Formulario de login con email y contraseña:
  - el email usa un campo de tipo email, para que el móvil muestre el teclado con la @, sin mayúscula inicial ni autocorrección
  - la contraseña tiene un botón para mostrarla u ocultarla
  - al pulsar "Intro" en el email, el foco pasa a la contraseña; al pulsarlo en la contraseña, se envía el formulario
- Validar el formulario en el cliente antes de enviarlo:
  - email obligatorio y con formato de email válido
  - contraseña obligatoria y con al menos 6 caracteres
  - los errores se muestran debajo de cada campo al pulsar "Iniciar sesión" y no se llama al backend
  - una vez mostrado un error, se vuelve a comprobar el campo al escribir y desaparece en cuanto es válido
- Mientras se envía el login, el botón muestra que está cargando y está desactivado, para que no se pueda enviar dos veces.
- Si el email o la contraseña son incorrectos, sale un toast con "Email o contraseña incorrectos", el usuario sigue en el login con el email escrito y la contraseña se borra.
- Si no se puede conectar con el servidor, sale un toast con "No se ha podido conectar con el servidor" y se conservan los dos campos para poder reintentar.
- Si el login es correcto, se va al listado de eventos. El login se reemplaza en la pila de navegación, de modo que el botón atrás (del navegador o del sistema) no vuelve al login.
- Al abrir la app con una sesión guardada, se va directamente al listado sin que se vea el login. Al recargar la página, la sesión se mantiene.
- Si al abrir la app no se puede recuperar la sesión guardada en 8 segundos (por ejemplo, sin conexión con una sesión caducada), se muestra el login con un toast "No se ha podido conectar con el servidor", en vez de dejar la pantalla en blanco. La sesión guardada no se borra: se recupera la siguiente vez que se abra la app con conexión.
- Si se intenta abrir una pantalla privada sin sesión, por ejemplo escribiendo /eventos en el navegador, se redirige al login.
- Si un usuario con la sesión iniciada entra en el login, se le lleva al listado.
- La ruta / lleva al listado con sesión y al login sin ella. Una ruta que no existe lleva a /.
- La cabecera del listado muestra el título "Eventos" y un botón con el icono de cerrar sesión. Debajo se muestran el nombre del usuario y su rol (Organizador o DJ), que se obtienen de su perfil.
- Al pulsar el icono de cerrar sesión:
  - se cierra la sesión y se va al login reemplazando la pila, de modo que el botón atrás no vuelve al listado
  - después, escribir /eventos en el navegador redirige al login
  - si falla el cierre de sesión, sale un toast con "No se ha podido cerrar la sesión" y la sesión se mantiene
  - no pide confirmación, porque se puede volver a entrar sin perder datos
- En el listado, el botón atrás no lleva nunca al login.
- Si tras un login correcto falla la carga del perfil, o si al abrir la app con sesión guardada falla, se cierra la sesión, sale el error en un toast y se queda en el login.
- Se usan los dos usuarios de prueba de las prácticas anteriores, un organizador y un DJ. En el README se explica cómo crearlos.

### Requisitos técnicos

- El estado de la sesión se guarda en un store de Pinia, reutilizado del frontend de Vue con los cambios mínimos. Las pantallas y las guardas del router leen la sesión de ese store.
- La validación del login es una función independiente de los componentes.

### Fuera de alcance

- Listado, detalle, creación, edición y borrado de eventos (iteraciones 12 y 13).
- Registro, edición del perfil y recuperar la contraseña.

## PLAN

1. Crear el proyecto en /frontend-ionic con el CLI de Ionic (`ionic start frontend-ionic blank --type vue`, sin Capacitor por ahora) y añadir `@supabase/supabase-js` y `pinia`. Crear frontend-ionic/.env.example con VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY, y añadir `.env` al .gitignore.
2. Configurar vite.config.js como en frontend-vue: alias `@` y `@backend` (carpeta src de la raíz), `dedupe` de `@supabase/supabase-js` y `server.fs.allow`. El supabaseClient de src/ ya lee `import.meta.env`, así que no hace falta uno nuevo y los servicios auth.js, perfiles.js y validacion.js se reutilizan sin cambios.
3. Copiar `stores/sesion.js` de frontend-vue sin cambios de lógica (usuario, perfil, cargarSesion, login y logout, con sus getters).
4. Router con `@ionic/vue-router` (`createRouter` con `createWebHistory`) y las rutas:
   - `/` redirige a `/eventos`
   - `/login` (LoginPage) y `/eventos` (EventosPage), en src/pages
   - ruta `/:pathMatch(.*)*` que redirige a `/`
   - un `beforeEach` que lee el store: si la ruta es privada (`meta.privada`) y no hay sesión va a `/login`; si va a `/login` con sesión va a `/eventos`
5. main.js: crear la app con Pinia y el router, y esperar a `cargarSesionConLimite` (utils/cargarSesion.js: `cargarSesion` con un tiempo máximo de 8 segundos, tras el cual lanza el error de conexión) antes de montar (con `try/catch`: si falla, se cierra la sesión y se guarda el mensaje para mostrarlo en un toast en el login). Con `router.isReady()` antes de montar, para que no se vea el login un instante.
6. Validación: se usa `validarLogin` del backend. Para el comportamiento "al escribir" se crea el composable `composables/useFormularioLogin.js` con el estado (email, contraseña, errores, enviando) y las funciones `validar` y `enviar`, sin etiquetas de Ionic, para poder probarlo sin montar componentes.
7. Pantallas:
   - `LoginPage.vue`: título, `ion-input` de email (`type="email"`, `inputmode="email"`, `autocapitalize="off"`, `autocomplete="email"`, `enterkeyhint="next"`) y de contraseña (`type="password"` con `ion-input-password-toggle`, `enterkeyhint="go"`), con `error-text` debajo de cada campo y `ion-button` con `ion-spinner` y desactivado mientras se envía. Intro en el email pasa el foco a la contraseña; en la contraseña envía. Si el login es correcto, `useIonRouter().navigate('/eventos', 'root', 'replace')`. Los errores del servidor salen con `toastController` (color danger, abajo) y se borra la contraseña salvo en el error de conexión.
   - `EventosPage.vue`: `ion-header` con título "Eventos" y botón con el icono `logOutOutline`, y en el contenido el texto provisional y el nombre y rol del usuario. El botón llama a `sesion.logout()` y navega a `/login` con `'root'` y `'replace'`; si falla, toast con el error.
8. Quitar de la plantilla blank lo que no se usa (`ExploreContainer`, página Home) y revisar `App.vue` (solo `ion-app` y `ion-router-outlet`).
9. Tests con Vitest en frontend-ionic/tests (misma configuración que frontend-vue, con jsdom): store de sesión, validación y composable del login, y guardas del router. Probar a mano en el navegador los casos de atrás y recarga. Las dependencias de test (`vitest`, `@vue/test-utils`, `jsdom`) se añaden si la plantilla no las trae ya configuradas.
10. Crear frontend-ionic/README.md (instalación, `.env`, arranque, tests y usuarios de prueba) y una sección inicial en ARCHITECTURE.md con la tabla de reutilización: sin cambios (servicios y validación), adaptado (store de sesión: ninguno; router: se cambia por el de Ionic) y nuevo (pages, composable del login).

## TEST_PLAN

| Caso | Resultado esperado | Resultado |
|---|---|---|
| Validar login con email y contraseña vacíos | Error en los dos campos | OK |
| Validar login con email mal escrito | Error en el email | OK |
| Validar login con contraseña "123" | Error en la contraseña | OK |
| Validar login con datos correctos | Sin errores | OK |
| Login correcto en el store | Guarda el usuario y su perfil | OK |
| Login incorrecto en el store | Error y no hay sesión | OK |
| Falla el perfil tras un login correcto | Se cierra la sesión, error y no hay sesión | OK |
| Cargar la sesión al recargar con sesión guardada | Recupera el usuario y su perfil | OK |
| Cargar la sesión sin sesión guardada | No hay sesión | OK |
| Falla el perfil al recargar con sesión guardada | Se cierra la sesión, error y no hay sesión | OK |
| Logout en el store | No queda usuario ni perfil | OK |
| Enviar el login vacío | Errores en los campos y no se llama al backend | OK |
| Enviar el login dos veces seguidas | Solo se llama una vez al backend mientras se envía | OK |
| Enviar el login con contraseña mal | Mensaje "Email o contraseña incorrectos", conserva el email y borra la contraseña | OK |
| Enviar el login sin conexión con el servidor | Mensaje "No se ha podido conectar con el servidor" y conserva email y contraseña | OK |
| Escribir un valor válido en un campo con error | El error de ese campo desaparece | OK |
| Escribir en un campo antes del primer envío | No muestra errores | OK |
| Enviar el login correcto (formulario) | Devuelve ok, sin errores, y llama a login con los datos escritos | OK |
| Escribir un valor todavía inválido en un campo con error | El error del campo se mantiene | OK |
| Guardar y tomar el error inicial | Se devuelve una vez y después queda vacío | OK |
| Ir a /eventos sin sesión | Redirige a /login | OK |
| Ir a /login sin sesión | Se muestra el login | OK |
| Ir a /login con sesión | Redirige a /eventos | OK |
| Ir a / con sesión | Redirige a /eventos | OK |
| Ir a / sin sesión | Redirige a /login | OK |
| Ir a una ruta que no existe | Redirige a / y de ahí a /eventos con sesión o a /login sin ella | OK |
| Recuperar la sesión a tiempo | Termina sin error y sin dejar el temporizador pendiente | OK |
| Falla la carga de la sesión antes del límite | Relanza su error | OK |
| La carga de la sesión no responde en 8 segundos | Lanza "No se ha podido conectar con el servidor" | OK |
| La carga de la sesión no responde antes de los 8 segundos | Sigue esperando | OK |
| Abrir la app sin sesión (navegador) | Se ve el login, sin cabecera ni botón atrás | OK |
| Tipo de campo del email (navegador) | El campo es de tipo email, sin mayúscula inicial ni autocorrección | OK |
| Pulsar el ojo de la contraseña (navegador) | Se muestra y se oculta | OK |
| Pulsar Intro en el email y después en la contraseña (navegador) | El foco pasa a la contraseña y después se envía | OK |
| Enviar sin conexión con el servidor (navegador) | Toast "No se ha podido conectar con el servidor" y se conservan los dos campos | OK |
| Enviar con la red lenta (navegador, con las peticiones retrasadas 4 s desde la consola) | Botón cargando y desactivado hasta que responde | OK |
| Login con la contraseña mal (navegador) | Toast "Email o contraseña incorrectos", sigue en el login con el email escrito y la contraseña vacía | OK |
| Login con el organizador de prueba (navegador) | Va a /eventos y se ve su nombre y "Organizador" | OK |
| Login con el DJ de prueba (navegador) | Va a /eventos y se ve su nombre y "DJ" | OK |
| Atrás del navegador tras el login | No vuelve al login | OK |
| Recargar /eventos con sesión | Sigue en /eventos con el nombre y el rol, sin ver el login | OK |
| Escribir /login con sesión (navegador) | Redirige a /eventos | OK |
| Pulsar cerrar sesión | Va al login sin pedir confirmación | OK |
| Atrás del navegador tras el logout | No vuelve a /eventos | OK |
| Escribir /eventos tras el logout | Redirige a /login | OK |
| Cerrar sesión sin conexión (navegador, con `fetch` roto desde la consola) | Toast "No se ha podido cerrar la sesión" y sigue en /eventos con la sesión | OK |
| Login con un usuario sin perfil (navegador, con la petición del perfil interceptada para que no devuelva datos) | Toast "Perfil no encontrado", no hay sesión y sigue en el login | OK |
| Abrir la app con una sesión caducada y sin conexión con el servidor (navegador, con la sesión guardada caducada y la URL de Supabase apuntando a un dominio que no existe) | Tras unos 8 segundos se muestra el login con el toast "No se ha podido conectar con el servidor" y la sesión guardada se conserva | OK |
| Abrir la app con esa misma sesión caducada cuando ya hay conexión | Recupera la sesión y va a /eventos | OK |

## AI_LOG

### Herramienta usada

- Herramienta: Claude Code
- Modelo: Claude Opus 5.5
- Tipo: modelo en la nube

### Uso realizado
- ayuda con el documento de la iteración (PLAN y TEST_PLAN)
- ayuda con el código

### Prompt importante 1
Lee la SPEC de la iteración 11 (docs/iteraciones-prac5/11-ionic-sesion.md, líneas 3 a 50) y redacta un plan de implementación paso a paso. No escribas código todavía: solo el plan.

### Decisión del estudiante:
- Acepté el plan que propuso la IA, porque cubre todos los requisitos de la SPEC.

### Correcciones manuales
- Al abrir la app con una sesión caducada guardada en el navegador y sin conexión con Supabase, la pantalla se quedaba en blanco: Supabase intentaba renovar el token sin parar y main.js esperaba a cargarSesion para montar la app. Añadí un tiempo máximo de 8 segundos (utils/cargarSesion.js): pasado ese tiempo se lanza el error de conexión y se muestra el login con un toast.
- Probando el cierre de sesión con la red caída, el toast mostraba "Failed to fetch", el mensaje del navegador en inglés, que no se entiende. En EventosPage.vue lo cambié por un mensaje fijo, "No se ha podido cerrar la sesión".

## COMMITS RELACIONADOS
e64d6e3394cfe8f5cac9e75d44b7416e63d4deda - spec it11
e28b320c69c5b3a009017208c3c835b983318f3d - plan it11
ba114ba344b97f187dd3d1accc860a7b6cf1a626 - test plan
036dc7d5124eb6235d0bff493ef8b18f39ff16e5 - proyecto ionic y sesion
d43a782378f3fe22384dbaaf3ef68d5e67c79abf - alias del backend y store de sesion
feaf09f4df0644b57a4e33f42d02729a3c039e54 - router y guardas de sesion
c7c321c1a29dcf434eaf227e73ad3a91cb4a535d - login y pantalla de eventos
63f794619e9f859baed5d85756eb1a8d89f9cd37 - tests y documentacion it11
fe08b598948eb28b511c5b09900073966549ff40 - tiempo maximo al cargar la sesion y readme it11
