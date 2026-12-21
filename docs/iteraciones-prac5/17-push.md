# Iteración 17 - Notificaciones push

## SPEC

### Objetivo

Avisar al organizador con una notificación push cuando un DJ envía una propuesta a uno de sus eventos, aunque no tenga la app abierta. El envío lo dispara el backend: un webhook de la base de datos llama a una Edge Function de Supabase, que envía la notificación con Web Push y claves VAPID. Las suscripciones de cada usuario se guardan en una tabla.

### Requisitos

- Evento que genera la notificación: se crea una propuesta (INSERT en `propuestas`). Se envía solo al organizador dueño del evento de esa propuesta, a todos los dispositivos en los que tenga las notificaciones activadas. El DJ que la envía no recibe nada.
- Contenido: título "Nueva propuesta" y texto "nombre del DJ ha enviado una propuesta a título del evento". Al tocar la notificación se abre la app en el detalle de ese evento (si la app ya estaba abierta, se usa esa ventana).
- Activar las notificaciones:
  - solo lo ve el organizador, en la pestaña "Propuestas", con un interruptor "Avisos de nuevas propuestas" y una línea que explica para qué sirven
  - el permiso del navegador no se pide al abrir la app ni al iniciar sesión, solo cuando el usuario activa el interruptor
  - al activarlo se crea la suscripción push del dispositivo y se guarda en la base de datos asociada al usuario
  - al desactivarlo se borra la suscripción de la base de datos y del navegador
  - el interruptor refleja el estado real de este dispositivo (permiso concedido y suscripción guardada)
- Si el usuario deniega el permiso, o ya lo tenía bloqueado: el interruptor queda desactivado y sale el aviso "Has bloqueado las notificaciones. Actívalas en los ajustes del navegador". No se guarda nada y la app funciona igual.
- Cerrar sesión: antes de cerrar la sesión se borra la suscripción de este dispositivo (en la base de datos y en el navegador), así que el usuario que sale deja de recibir avisos en ese dispositivo. Si no se puede borrar (por ejemplo, sin conexión), la sesión se cierra igualmente, y la Edge Function elimina las suscripciones que el servicio push da por caducadas (respuestas 404 o 410).
- Si otro usuario inicia sesión en el mismo dispositivo y activa los avisos, la suscripción pasa a ser suya: una misma suscripción no se guarda para dos usuarios.
- Sin conexión: el interruptor no se puede cambiar y se avisa con "Sin conexión. No se pueden cambiar los avisos".
- Donde no está disponible (navegador sin Push API, como Safari en iOS sin instalar la PWA, o la app nativa de Capacitor, que necesitaría FCM) no sale el interruptor y no hay ningún error.
- Se prueba en un dispositivo emulado de Android, con la PWA desplegada en Netlify (HTTPS), y se graba en vídeo.

### Requisitos técnicos

- Tabla `push_suscripciones` (migración en `supabase/migrations`): `id`, `user_id` (referencia a `perfiles`), `endpoint` (único), `p256dh`, `auth` y `creado_en`. Con RLS: cada usuario solo ve, inserta, actualiza y borra sus filas. La Edge Function las lee con la clave de servicio.
- El `upsert` por `endpoint` es lo que hace que una suscripción cambie de usuario.
- Servicio nuevo en la capa de servicios de `src` (`suscripciones.js`) para guardar y borrar suscripciones, con sus tests.
- Claves VAPID: la pública va en `VITE_VAPID_PUBLIC_KEY` del frontend (también en Netlify), y la privada y el subject en los secretos de la Edge Function. La privada no está en el repositorio.
- Database Webhook sobre INSERT de `propuestas` que llama a la Edge Function `notificar-propuesta`, con una cabecera secreta compartida que la función comprueba. La función busca el evento y su organizador, lee las suscripciones y envía el push con la librería `web-push`. El código de la función está en `supabase/functions/notificar-propuesta`.
- El service worker pasa de `generateSW` a `injectManifest` (`src/sw.js`): conserva la precaché y `navigateFallback` de la it15 y añade los eventos `push` (muestra la notificación) y `notificationclick` (abre o enfoca la app en el detalle del evento).
- Composable `usePush.js` con el estado del interruptor, la comprobación de soporte y los errores traducidos a los mensajes de arriba. Se prueba con Vitest con `PushManager`, `Notification` y el servicio simulados.
- `useCerrarSesion` borra la suscripción antes de cerrar la sesión y no se detiene si falla.

### Fuera de alcance

- Notificaciones para el DJ (por ejemplo, cuando se acepta o rechaza una propuesta, porque no existe esa acción).
- Push nativo con Firebase Cloud Messaging en la app de Capacitor, e iOS.
- Elegir qué eventos avisan, historial de notificaciones o horarios de silencio.
- Reintentos de envío o colas: si el servicio push falla, no se reenvía.

## PLAN

1. Backend, migración `supabase/migrations/20261221_04_push_suscripciones.sql`: tabla `push_suscripciones` (`id`, `user_id` referencia a `perfiles` con borrado en cascada, `endpoint` único, `p256dh`, `auth`, `creado_en`), RLS activado y políticas para que cada usuario vea, inserte, actualice y borre solo sus filas. Se aplica en el SQL Editor de Supabase.
2. Servicio `src/services/suscripciones.js` con `guardarSuscripcion(suscripcion)` (`upsert` por `endpoint` con el usuario de la sesión, para que una suscripción pase al usuario nuevo) y `borrarSuscripcion(endpoint)`. Los errores se traducen como en el resto de servicios. Tests en `tests/suscripciones.test.js`, con el cliente de Supabase simulado.
3. Edge Function `supabase/functions/notificar-propuesta/index.ts`:
   - comprueba la cabecera secreta del webhook y responde 401 si no coincide
   - del registro nuevo de `propuestas` saca el evento y el DJ, y con la clave de servicio lee el título del evento, su organizador y el nombre del DJ
   - lee las suscripciones del organizador y envía a cada una un push con `web-push` (VAPID) con `{ titulo, cuerpo, url: '/eventos/<id>' }`
   - si el servicio push responde 404 o 410, borra esa suscripción
   - si falla otro envío, lo registra en el log y sigue con las demás
   - responde 200 aunque no haya suscripciones
4. Claves y despliegue (a mano, con la CLI de Supabase y el panel):
   - generar las claves VAPID con `npx web-push generate-vapid-keys`
   - secretos de la función: `VAPID_PRIVATE_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_SUBJECT` y `WEBHOOK_SECRET`
   - `supabase functions deploy notificar-propuesta`
   - Database Webhook en INSERT de `propuestas` hacia la función, con la cabecera `x-webhook-secret`
   - `VITE_VAPID_PUBLIC_KEY` en `frontend-ionic/.env.local` y en el panel de Netlify
5. Service worker propio: en vite.config.js, `VitePWA` con `strategies: 'injectManifest'`, `srcDir: 'src'` y `filename: 'sw.js'`. En `src/sw.js`:
   - `precacheAndRoute(self.__WB_MANIFEST)`, `cleanupOutdatedCaches` y `NavigationRoute` hacia `index.html`, para mantener lo de la it15 (con `globIgnores` de los chunks legacy)
   - `skipWaiting` y `clientsClaim`, para seguir con `autoUpdate`
   - `push`: lee el JSON y muestra la notificación con `showNotification`, con el icono de la PWA y la url en `data`
   - `notificationclick`: cierra la notificación y enfoca una ventana abierta de la app (navegando a la url) o abre una nueva
   - se comprueba que el build sigue generando el manifest y la precaché, y que el aviso sin conexión de la it15 sigue funcionando
6. Composable `src/composables/usePush.js`:
   - `soportado` (hay `serviceWorker`, `PushManager` y `Notification`, y no es `Capacitor.isNativePlatform()`), `activo`, `bloqueado` y `cambiando` (refs)
   - `comprobar()`: mira `Notification.permission` y si el navegador tiene una suscripción guardada para este usuario
   - `activar()`: sin conexión avisa "Sin conexión. No se pueden cambiar los avisos"; pide el permiso con `Notification.requestPermission()` (si no se concede, `bloqueado` y el aviso de bloqueo); suscribe con `pushManager.subscribe` y la clave pública, y guarda la suscripción con el servicio. Si falla guardar, anula la suscripción del navegador y avisa
   - `desactivar()`: borra de la base de datos y luego `unsubscribe()`
   - `quitarSuscripcion()`: lo usa el cierre de sesión; borra y anula sin lanzar errores
7. Interfaz: en `PropuestasPage.vue`, solo para el organizador y solo si `soportado`, una `ion-item` con un `ion-toggle` "Avisos de nuevas propuestas" y una nota con la explicación, arriba del listado. El interruptor está desactivado mientras `cambiando` o si está bloqueado, y muestra el aviso de bloqueo en ese caso. `useCerrarSesion` llama a `quitarSuscripcion()` antes de `sesion.logout()`, sin esperar más de lo necesario y sin detener el cierre si falla.
8. Tests con Vitest:
   - usePush.spec.js: no soportado (sin PushManager y en nativo), activar con permiso, permiso denegado, permiso ya bloqueado, sin conexión, falla guardar (se anula la suscripción), desactivar, y `quitarSuscripcion` sin lanzar errores
   - PropuestasPage.spec.js: el interruptor sale solo al organizador y solo si hay soporte, y refleja el estado
   - useCerrarSesion: borra la suscripción antes de salir y sale aunque falle
   - sw.spec.js: los manejadores de `push` y `notificationclick` con el scope del service worker simulado
9. Probar en el navegador con `npm run build` y `npm run preview` (el service worker no existe en `dev`), con el usuario organizador de prueba: el interruptor se activa, se pide el permiso y aparece la fila en `push_suscripciones`; al desactivarlo y al cerrar sesión se borra; el DJ de prueba envía una propuesta y llega la notificación; al tocarla se abre el detalle del evento; con el permiso bloqueado sale el aviso.
10. Probar en el emulador Android (Pixel 7) con la PWA desplegada en Netlify, con la app cerrada: activar los avisos y conceder el permiso, cerrar la app, enviar una propuesta como DJ (desde el navegador del ordenador), y comprobar que llega la notificación y que al tocarla se abre el detalle. Comprobar también el bloqueo del permiso, el cierre de sesión y que la app de Capacitor no muestra el interruptor. Grabar el vídeo.


## TEST_PLAN

| Caso | Resultado esperado | Resultado |
|---|---|---|
| Migración: tabla `push_suscripciones` | Existe con `endpoint` único, `user_id` con borrado en cascada y RLS activado | Pendiente |
| RLS: usuario ajeno | Un usuario no ve ni borra las suscripciones de otro | Pendiente |
| Servicio: guardar suscripción | Hace `upsert` por `endpoint` con el usuario de la sesión | Pendiente |
| Servicio: la suscripción pasa a otro usuario | Guardar el mismo `endpoint` con otro usuario no crea una fila nueva y cambia el `user_id` | Pendiente |
| Servicio: sin sesión | Guardar sin usuario lanza un error comprensible | Pendiente |
| Servicio: error de la base de datos | Lanza un error con mensaje de la app, no el del navegador | Pendiente |
| Servicio: borrar suscripción | Borra la fila de ese `endpoint` | Pendiente |
| Edge Function: cabecera secreta incorrecta o ausente | Responde 401 y no envía nada | Pendiente |
| Edge Function: propuesta nueva con suscripciones | Envía un push a cada suscripción del organizador del evento, y no a las de otros usuarios | Pendiente |
| Edge Function: contenido del push | Título "Nueva propuesta", texto con el nombre del DJ y el título del evento, y la url `/eventos/<id>` | Pendiente |
| Edge Function: organizador sin suscripciones | Responde 200 y no envía nada | Pendiente |
| Edge Function: suscripción caducada (404 o 410) | La borra de la tabla y sigue con las demás | Pendiente |
| Edge Function: falla el envío a una suscripción | Lo registra en el log y envía a las demás | Pendiente |
| Webhook: INSERT en `propuestas` | Una propuesta enviada por un DJ dispara la función | Pendiente |
| Service worker: build | El build genera `sw.js`, el manifest y la precaché sin los chunks legacy | Pendiente |
| Service worker: lo de la it15 | La app sigue abriéndose sin conexión y el aviso de sin conexión sigue funcionando | Pendiente |
| Service worker: evento `push` | Muestra la notificación con el título, el texto, el icono de la PWA y la url en `data` | Pendiente |
| Service worker: `push` sin datos o con JSON incorrecto | No lanza error y muestra una notificación genérica | Pendiente |
| Service worker: `notificationclick` con la app abierta | Cierra la notificación y enfoca la ventana existente en la url | Pendiente |
| Service worker: `notificationclick` con la app cerrada | Abre una ventana nueva en la url | Pendiente |
| usePush: navegador sin Push API | `soportado` es falso | Pendiente |
| usePush: app nativa de Capacitor | `soportado` es falso | Pendiente |
| usePush: activar con permiso concedido | Suscribe con la clave pública, guarda la suscripción y `activo` es verdadero | Pendiente |
| usePush: permiso denegado en la petición | No guarda nada, `bloqueado` es verdadero y avisa "Has bloqueado las notificaciones. Actívalas en los ajustes del navegador" | Pendiente |
| usePush: permiso ya bloqueado | No vuelve a pedirlo, `bloqueado` es verdadero y avisa | Pendiente |
| usePush: sin conexión | Avisa "Sin conexión. No se pueden cambiar los avisos" y no cambia nada | Pendiente |
| usePush: falla guardar la suscripción | Anula la suscripción del navegador, `activo` sigue falso y avisa | Pendiente |
| usePush: desactivar | Borra la suscripción de la base de datos y del navegador y `activo` es falso | Pendiente |
| usePush: `cambiando` | Es verdadero mientras activa o desactiva y falso al terminar, con éxito o con error | Pendiente |
| usePush: `comprobar` | `activo` es verdadero solo con permiso concedido y suscripción del navegador | Pendiente |
| usePush: `quitarSuscripcion` | Borra y anula la suscripción sin lanzar nunca un error | Pendiente |
| Propuestas (componente): organizador con soporte | Sale el interruptor "Avisos de nuevas propuestas" con su explicación | Pendiente |
| Propuestas (componente): DJ | No sale el interruptor | Pendiente |
| Propuestas (componente): sin soporte | No sale el interruptor ni ningún error | Pendiente |
| Propuestas (componente): estado | El interruptor refleja `activo`, y está desactivado si `cambiando` o `bloqueado` | Pendiente |
| Cerrar sesión: borra la suscripción | Llama a `quitarSuscripcion` antes de `logout` | Pendiente |
| Cerrar sesión: falla el borrado | La sesión se cierra igualmente | Pendiente |
| Lint, tests y build | `npm run lint`, `npm run test:unit` y `npm run build` sin errores; los tests de servicios en `tests/suscripciones.test.js` | Pendiente |
| Navegador (preview): activar | Se pide el permiso solo al activar el interruptor, no al abrir la app ni al iniciar sesión, y aparece la fila en `push_suscripciones` | Pendiente |
| Navegador (preview): notificación | Con el organizador suscrito, una propuesta de un DJ de prueba genera la notificación con el contenido esperado | Pendiente |
| Navegador (preview): tocar la notificación | Abre el detalle del evento de la propuesta | Pendiente |
| Navegador (preview): desactivar y cerrar sesión | Desactivar y cerrar sesión borran la fila de `push_suscripciones` | Pendiente |
| Navegador (preview): permiso bloqueado | El interruptor queda desactivado con el aviso y no se guarda nada | Pendiente |
| Navegador (preview): el DJ no recibe nada | El DJ que envía la propuesta no recibe ninguna notificación | Pendiente |
| Emulador: activar los avisos | En la PWA de Netlify, el organizador activa el interruptor y concede el permiso de Android | Pendiente |
| Emulador: notificación con la app cerrada | Con la app cerrada, llega la notificación al enviarse una propuesta | Pendiente |
| Emulador: tocar la notificación | Abre la app en el detalle del evento | Pendiente |
| Emulador: permiso bloqueado | Con el permiso bloqueado en los ajustes, sale el aviso y no se guarda nada | Pendiente |
| Emulador: cerrar sesión | Tras cerrar sesión ya no llegan notificaciones a ese dispositivo | Pendiente |
| Emulador: app de Capacitor | No sale el interruptor | Pendiente |
| Datos de prueba | Las propuestas y suscripciones creadas en las pruebas se borran al terminar | Pendiente |
