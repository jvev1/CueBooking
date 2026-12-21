// Manejo de las notificaciones push en el service worker. Está en un archivo aparte
// (que recibe el scope del service worker) para poder probarlo con Vitest.

const ICONO = '/pwa-192x192.png';

/** Datos del push: JSON con titulo, cuerpo y url. Si no hay datos o no son válidos, uno genérico. */
function leerAviso(evento) {
  try {
    const aviso = evento.data?.json();
    if (aviso && typeof aviso === 'object') return aviso;
  } catch {
    // JSON incorrecto: se usa el aviso genérico
  }
  return {};
}

export function registrarPush(scope) {
  scope.addEventListener('push', (evento) => {
    const aviso = leerAviso(evento);
    evento.waitUntil(
      scope.registration.showNotification(aviso.titulo || 'CueBooking', {
        body: aviso.cuerpo || 'Tienes novedades en CueBooking',
        icon: ICONO,
        badge: ICONO,
        data: { url: aviso.url || '/' },
      }),
    );
  });

  scope.addEventListener('notificationclick', (evento) => {
    evento.notification.close();
    const url = new URL(evento.notification.data?.url || '/', scope.location.origin).href;

    evento.waitUntil(
      scope.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ventanas) => {
        // Si la app ya está abierta, se enfoca y se lleva a la url; si no, se abre una ventana
        const abierta = ventanas.find((ventana) => ventana.url.startsWith(scope.location.origin));
        if (abierta) {
          return abierta.navigate(url).then((ventana) => (ventana ?? abierta).focus());
        }
        return scope.clients.openWindow(url);
      }),
    );
  });
}
