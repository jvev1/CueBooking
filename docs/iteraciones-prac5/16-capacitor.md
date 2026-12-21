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

## PLAN

1. Instalar `@capacitor/core`, `@capacitor/android` y `@capacitor/geolocation`, y `@capacitor/cli` y `@capacitor/assets` como dependencias de desarrollo. Crear el `capacitor.config.json` con `npx cap init CueBooking es.ua.cuebooking --web-dir=dist`, y añadir android/ al .gitignore de frontend-ionic, porque se puede regenerar.
2. Service worker solo en la web: en vite.config.js poner `injectRegister: false` en `VitePWA`, y en main.js registrarlo a mano con `registerSW` de `virtual:pwa-register` solo si `Capacitor.isNativePlatform()` es falso. Se comprueba que el build web sigue registrándolo y que ya no hay script de registro en el index.html.
3. `utils/ciudad.js` con `obtenerCiudad(latitud, longitud)`: redondea las coordenadas a 2 decimales, pide la ciudad con `fetch` a la API de geocodificación inversa de BigDataCloud (`reverse-geocode-client`, `localityLanguage=es`) y devuelve el campo `city` o, si está vacío, `locality`, o `null` si no hay ninguno. Si falla la red o el servicio devuelve un error, lanza el error.
4. Composable `useUbicacion.js`:
   - `buscando` (ref) y `usarMiUbicacion()`, que devuelve la ciudad o `null`. Si ya está buscando, no hace nada. Los errores no se lanzan: se avisan con `mostrarError` y se devuelve `null`.
   - en la app nativa (`Capacitor.isNativePlatform()`), antes de pedir la posición comprueba los permisos con `Geolocation.checkPermissions()` y, si están en "prompt" o "prompt-with-rationale", los pide con `requestPermissions({ permissions: ['location'] })`. Si no quedan concedidos, avisa "No has dado permiso para usar la ubicación. Escribe la ciudad a mano".
   - en el navegador no se piden los permisos a mano (el plugin no lo implementa en la web): se llama directamente a `getCurrentPosition` y es el navegador el que pregunta.
   - la posición se pide con `enableHighAccuracy: false` y `timeout: 10000`. Un error de permiso (código 1 en el navegador) da el aviso de permiso denegado, y cualquier otro error da "No se ha podido obtener tu ubicación".
   - después llama a `obtenerCiudad`. Si lanza error, "No se ha podido obtener la ciudad", y si devuelve `null`, "No se ha podido determinar la ciudad".
5. `FormularioEvento.vue`: el campo "Ciudad" lleva un `ion-button` de tipo clear en el slot `end` con el icono `locate-outline` y el texto accesible "Usar mi ubicación". Se desactiva y muestra un `ion-spinner` mientras `buscando` es verdadero. Al pulsarlo, si el composable devuelve una ciudad, se guarda en `campos.ciudad`, y como el campo ya está enlazado con `v-model`, cuenta como cambio y se revalida solo.
6. Tests con Vitest (el plugin, `@capacitor/core`, `fetch` y los avisos simulados):
   - ciudad.spec.js: redondeo de las coordenadas en la URL, `city`, `locality` cuando `city` está vacío, ninguna ciudad, y error de red y de HTTP
   - useUbicacion.spec.js: en el navegador (ciudad correcta, permiso denegado, posición no disponible, tiempo agotado, sin ciudad, fallo de la consulta) y en la app nativa (permiso ya concedido, permiso en prompt que se concede, permiso en prompt que se deniega, permiso denegado), que `buscando` sube y baja, y que una segunda pulsación mientras busca no hace nada
   - FormularioEvento.spec.js: el botón rellena la ciudad, se desactiva mientras busca y no toca la ciudad si el composable devuelve `null`
7. Proyecto Android: `npx cap add android`, con el JDK de Android Studio (`JAVA_HOME`). Iconos con `@capacitor/assets` desde una imagen de 1024x1024 generada de public/icon.svg (en la carpeta assets/, que sí se guarda). Scripts de npm en package.json: `android:preparar` (build web, `cap sync android` y generar los iconos) y `android:ejecutar` (`cap run android`). Se comprueba que el AndroidManifest tiene los permisos de ubicación del plugin (ACCESS_COARSE_LOCATION y ACCESS_FINE_LOCATION).
8. Probar en el navegador con el servidor de desarrollo, con los usuarios de prueba: el botón rellena la ciudad y se puede editar, pregunta al descartar, y los cuatro errores dan sus mensajes, simulando la geolocalización del navegador y la consulta de la ciudad con respuestas interceptadas. También que se puede crear y editar un evento sin usar el botón.
9. Probar en el emulador Android (Pixel 7) con la app nativa:
   - la app arranca, inicia sesión y se ve igual que la versión web, con los tabs y el aviso de sin conexión
   - ubicación simulada con `adb emu geo fix` (por ejemplo Alicante): se pide el permiso la primera vez, se concede y se rellena la ciudad
   - permiso denegado (una vez, y con "no volver a preguntar") da el aviso y deja la ciudad como estaba
   - GPS apagado (`adb shell settings put secure location_mode 0`) da "No se ha podido obtener tu ubicación"
   - con el modo avión y el permiso concedido, "No se ha podido obtener la ciudad"
   - la ciudad rellenada se puede editar y guardar el evento

