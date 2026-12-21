# Iteración 16 - App Android con Capacitor y geolocalización

## SPEC

### Objetivo

Generar la app Android con Capacitor a partir de frontend-ionic y usar una API del dispositivo, la geolocalización, en el formulario de evento: un botón rellena la ciudad con la ubicación actual del usuario. La funcionalidad tiene que comportarse bien si el usuario deniega el permiso y también al ejecutar la app en el navegador.

### Requisitos

- La app se puede ejecutar en un emulador Android (o en un móvil) como app nativa, con el nombre "CueBooking" y el mismo icono que la PWA. Se ve y se comporta como la versión web: login, tabs, eventos y propuestas.
- La carpeta del proyecto nativo (android/) no se guarda en el repositorio, porque se puede regenerar. El README explica cómo regenerarla y ejecutarla.
- En el formulario de evento (crear y editar) hay un botón con un icono de ubicación junto al campo "Ciudad", con el texto accesible "Usar mi ubicación".
- Al pulsarlo:
  - si hace falta, pide el permiso de ubicación (aproximada) del dispositivo
  - mientras obtiene la ubicación y la ciudad, el botón está desactivado y muestra un indicador de carga, así que no se puede pulsar dos veces
  - con las coordenadas se consulta la ciudad a un servicio de geocodificación inversa, y se escribe en el campo "Ciudad", sustituyendo lo que hubiera
  - la ciudad rellenada se puede editar a mano, cuenta como un cambio del formulario (pregunta al descartar) y se valida como el resto de los campos
- Casos de error. En todos se queda el formulario como estaba, sin tocar la ciudad, y se avisa con un toast:
  - el usuario deniega el permiso: "No has dado permiso para usar la ubicación. Escribe la ciudad a mano" (si lo denegó marcando "no volver a preguntar", pulsar el botón otra vez vuelve a mostrar el mismo mensaje)
  - no se puede obtener la posición (GPS apagado, sin señal, o pasan más de 10 segundos): "No se ha podido obtener tu ubicación"
  - se obtiene la posición pero falla la consulta de la ciudad (sin conexión o error del servicio): "No se ha podido obtener la ciudad"
  - el servicio no devuelve ninguna ciudad para esas coordenadas (por ejemplo en el mar): "No se ha podido determinar la ciudad"
- En el navegador (ordenador o móvil) funciona igual con la geolocalización del navegador, que pide su propio permiso. Los permisos denegados y los fallos dan los mismos mensajes. Como el navegador solo la permite en HTTPS o en localhost, en otro caso sale "No se ha podido obtener tu ubicación".
- El formulario no depende del botón: se puede crear y editar un evento escribiendo la ciudad, con o sin ubicación, con o sin permiso.
- En la app nativa no se registra el service worker de la PWA. Con la app dentro del dispositivo no hace falta, y guardaría versiones antiguas de la app en la caché.
- El aviso de sin conexión y el resto de la app funcionan igual en la app nativa.

### Requisitos técnicos

- Se añaden `@capacitor/core`, `@capacitor/android`, `@capacitor/geolocation` y `@capacitor/cli`. El `capacitor.config.json` tiene `appId`, `appName: 'CueBooking'` y `webDir: 'dist'`.
- La lógica va en un composable `useUbicacion.js`, que llama al plugin y devuelve el estado de carga y la ciudad, con los errores ya traducidos a los mensajes de arriba. Así se puede probar con Vitest con el plugin y la consulta simulados.
- La consulta de la ciudad se hace en `utils/ciudad.js` con `fetch` a un servicio gratuito de geocodificación inversa sin clave que permite peticiones desde el navegador (BigDataCloud). Solo se le envían las coordenadas redondeadas a 2 decimales (unos 1000 metros), que es suficiente para una ciudad y no manda la posición exacta.
- Se pide la ubicación aproximada (`enableHighAccuracy: false`) con un tiempo máximo de 10 segundos. En AndroidManifest se declaran los permisos de ubicación que añade el plugin.
- El service worker se registra solo si `Capacitor.isNativePlatform()` es falso.
- Scripts de npm para construir y sincronizar el proyecto nativo (`npm run build` y `npx cap sync android`).

### Fuera de alcance

- iOS y publicar la app en Google Play.
- Guardar las coordenadas del evento, buscar eventos cercanos o mostrar mapas.
- Seguir la ubicación en tiempo real.
- Otros plugins (cámara, compartir) y las notificaciones push nativas.
