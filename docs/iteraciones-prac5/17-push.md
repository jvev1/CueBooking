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
