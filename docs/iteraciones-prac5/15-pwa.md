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

## PLAN

1. Instalar `vite-plugin-pwa` y `@vite-pwa/assets-generator` como dependencias de desarrollo en frontend-ionic.
2. Iconos: un icono base sencillo en `public/icon.svg` (fondo con el color de la app y una nota musical) y un script `npm run generar-iconos` con el generador de assets, que crea en public/ los PNG de 192x192, 512x512, el maskable de 512x512 y el apple-touch-icon de 180x180. Los PNG generados se guardan en el repositorio, para que el build no dependa del generador.
3. vite.config.js: añadir `VitePWA` con `registerType: 'autoUpdate'` y el manifest de la SPEC (nombre y nombre corto "CueBooking", `lang: 'es'`, `display: 'standalone'`, `start_url` y `scope` "/", `theme_color` con el azul principal de Ionic, fondo blanco y los tres iconos). En `workbox`:
   - `globPatterns` solo con los archivos del build (js, css, html, png, svg) y `globIgnores` para los chunks de `@vitejs/plugin-legacy`, que no hacen falta en los navegadores que soportan service worker
   - `navigateFallback: 'index.html'`, para que las rutas de la app se abran sin conexión
   - sin `runtimeCaching`, así las peticiones a Supabase nunca pasan por la caché
4. index.html: añadir `theme-color`, la descripción y el `apple-touch-icon`. Las etiquetas de iOS que ya había se dejan. El enlace al manifest y el registro del service worker los pone el plugin.
5. Composable `useConexion.js`: devuelve `enLinea`, un `ref` que empieza con `navigator.onLine` y se actualiza con los eventos `online` y `offline` de `window`. Los listeners se quitan al desmontar.
6. Componente `AvisoSinConexion.vue`: una franja con el texto "Sin conexión. Algunas acciones no estarán disponibles" y un icono, con el color de aviso de Ionic y respetando la zona segura de arriba (`safe-area-inset-top`), que solo se muestra si `enLinea` es falso. Se pone en `App.vue` encima de `ion-router-outlet`, de forma que ocupe su sitio y las pantallas queden debajo sin que se tape ninguna cabecera.
7. Comprobar que los errores sin conexión ya salen con los mensajes de la app y no con los del navegador: login, listados, detalle, crear, editar, eliminar, enviar y retirar. Si alguna acción deja pasar el mensaje del navegador, se pasa por `mensajeDeError`, el helper que ya usan las demás. No se espera tocar nada más.
8. Tests con Vitest:
   - useConexion.spec.js: el valor inicial, el cambio con `offline` y `online` y que se quitan los listeners al desmontar
   - AvisoSinConexion.spec.js: el aviso solo está si no hay conexión, con su texto
9. Despliegue en Netlify (si se prefiere otro hosting solo cambia el archivo de configuración):
   - `netlify.toml` en la raíz del repositorio, con `base = "frontend-ionic"`, el comando `npm run build`, el directorio `dist` y la redirección `/*` a `/index.html` con código 200. La base es frontend-ionic, pero Netlify clona todo el repositorio, así que `@backend` (la carpeta src de la raíz) sigue funcionando.
   - en el panel del hosting, las variables de entorno `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, con los mismos valores del .env local. El .env sigue sin subirse al repositorio.
   - el despliegue lo hace el estudiante desde su cuenta del hosting. La URL se apunta en el README.
10. Probar en el navegador con el build, no con el servidor de desarrollo (`npm run build` y `npm run preview`): el manifest y el service worker en las DevTools (Application), el aviso sin conexión poniendo la pestaña en Offline, que la app ya cargada se abre sin conexión y que las acciones sin conexión fallan con los mensajes de la app.
11. Probar en un móvil real con la URL desplegada: instalarla, abrirla desde el icono (pantalla completa), activar el modo avión para ver el aviso y los mensajes, desactivarlo y reintentar. Después, desplegar una versión nueva y comprobar que el móvil la coge. Se hace con el dispositivo del estudiante, con una captura o un vídeo corto como prueba.
12. Actualizar `docs/ARCHITECTURE.md` (PWA y aviso sin conexión, brevemente) y el README (URL de despliegue y cómo instalarla).

