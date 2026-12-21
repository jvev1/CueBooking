# Iteración 15 - PWA instalable y desplegada

## SPEC

### Objetivo

Convertir la app en una PWA instalable y desplegarla en un hosting con HTTPS, para poder instalarla en el móvil desde el navegador y abrirla como una app. Si no hay conexión, la app tiene que avisarlo con un mensaje comprensible en lugar del error del navegador.

### Requisitos

- La app tiene un manifest con el nombre "CueBooking", el nombre corto "CueBooking", el idioma español, `display: standalone`, `start_url` y `scope` en "/", y los colores de tema y de fondo de la app.
- Tiene iconos de 192x192 y 512x512, y uno de 512x512 maskable para que Android lo recorte bien. También un icono para iOS (apple-touch-icon), y las etiquetas del `index.html` para añadirla a la pantalla de inicio.
- La app se puede instalar: Chrome en Android ofrece "Instalar aplicación" y al abrirla desde el icono se ve a pantalla completa, sin la barra del navegador.
- Un service worker guarda los archivos de la app (HTML, JS, CSS e iconos), de forma que con la app ya cargada una vez se abre aunque no haya conexión.
- Los datos no se guardan en caché: las peticiones a Supabase siempre van a la red, para no enseñar propuestas o eventos antiguos como si fueran los actuales. Sin conexión no se ven datos, solo se avisa.
- Qué pasa sin conexión:
  - arriba de las pantallas sale un aviso fijo "Sin conexión. Algunas acciones no estarán disponibles", que desaparece solo cuando vuelve la conexión
  - lo que se había cargado antes de perder la conexión se sigue viendo
  - las acciones que necesitan el backend (iniciar sesión, cargar, crear, editar, eliminar, enviar o retirar) fallan con los mensajes que ya tienen ("No se ha podido conectar con el servidor", "No se han podido cargar los eventos"...), nunca con el error del navegador, y no pierden lo escrito en los formularios
  - al volver la conexión se puede reintentar con los botones "Reintentar" y tirando de la lista hacia abajo, sin recargar la app
  - si la app se abre sin conexión y sin haberla cargado nunca antes, solo puede salir la página de error del navegador, porque todavía no hay nada guardado. Es una limitación conocida.
- Actualizaciones: cuando hay una versión nueva desplegada, el service worker la descarga y la app la usa la siguiente vez que se abre, sin que el usuario tenga que hacer nada.
- Despliegue:
  - la app está desplegada en un hosting con HTTPS y su URL se pone en el README
  - al abrir o recargar una ruta de la app (por ejemplo /eventos o /propuestas) no sale un 404: el hosting devuelve el `index.html`
  - las claves de Supabase (la URL y la clave anónima) se configuran en el hosting como variables de entorno, no se suben al repositorio
  - lo que se ve y se hace en la app desplegada es lo mismo que en local, con los mismos usuarios de prueba
- Se comprueba en un móvil real: instalarla, abrirla desde el icono, ver el aviso sin conexión con el modo avión y comprobar que vuelve al recuperar la conexión.

### Requisitos técnicos

- El manifest y el service worker se generan con `vite-plugin-pwa`, con la estrategia de actualización automática (`registerType: 'autoUpdate'`). La caché del service worker solo incluye los archivos del build.
- El estado de la conexión se obtiene con `navigator.onLine` y los eventos `online` y `offline`, en un composable `useConexion`, y el aviso es un componente que se pone en `App.vue`.
- El hosting es el mismo para las variables de entorno y para la redirección de las rutas al `index.html`.

### Fuera de alcance

- Usar la app con datos sin conexión (caché de datos, cola de acciones pendientes o sincronización al volver la conexión).
- Notificaciones push, que son otra iteración.
- Un botón propio de "Instalar" dentro de la app: se usa el que ofrece el navegador.
- Publicar la app en las tiendas de aplicaciones.
