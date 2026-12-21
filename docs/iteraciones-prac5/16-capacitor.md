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

## TEST_PLAN

| Caso | Resultado esperado | Resultado |
|---|---|---|
| Ciudad: redondeo de coordenadas | La URL lleva latitud y longitud con 2 decimales y `localityLanguage=es` | Pendiente |
| Ciudad: respuesta con `city` | Devuelve `city` | Pendiente |
| Ciudad: `city` vacío | Devuelve `locality` | Pendiente |
| Ciudad: sin `city` ni `locality` | Devuelve `null` | Pendiente |
| Ciudad: falla la red | Lanza el error | Pendiente |
| Ciudad: el servicio responde con error HTTP | Lanza el error | Pendiente |
| Ubicación (navegador): todo correcto | Devuelve la ciudad y no avisa de ningún error | Pendiente |
| Ubicación (navegador): permiso denegado (código 1) | Avisa "No has dado permiso para usar la ubicación. Escribe la ciudad a mano" y devuelve `null` | Pendiente |
| Ubicación (navegador): posición no disponible (código 2) | Avisa "No se ha podido obtener tu ubicación" y devuelve `null` | Pendiente |
| Ubicación (navegador): tiempo agotado (código 3) | Avisa "No se ha podido obtener tu ubicación" y devuelve `null` | Pendiente |
| Ubicación (navegador): la posición se pide con 10 segundos y sin alta precisión | `getCurrentPosition` se llama con `enableHighAccuracy: false` y `timeout: 10000` | Pendiente |
| Ubicación (navegador): falla la consulta de la ciudad | Avisa "No se ha podido obtener la ciudad" y devuelve `null` | Pendiente |
| Ubicación (navegador): el servicio no devuelve ciudad | Avisa "No se ha podido determinar la ciudad" y devuelve `null` | Pendiente |
| Ubicación (navegador): no se piden los permisos a mano | No se llama a `checkPermissions` ni a `requestPermissions` | Pendiente |
| Ubicación (nativa): permiso ya concedido | No pide el permiso y devuelve la ciudad | Pendiente |
| Ubicación (nativa): permiso en "prompt" que se concede | Lo pide con `requestPermissions` y devuelve la ciudad | Pendiente |
| Ubicación (nativa): permiso en "prompt" que se deniega | Avisa del permiso denegado, no pide la posición y devuelve `null` | Pendiente |
| Ubicación (nativa): permiso denegado | Avisa del permiso denegado sin volver a pedirlo y devuelve `null` | Pendiente |
| Ubicación: estado `buscando` | Es verdadero mientras busca y falso al terminar, con éxito o con error | Pendiente |
| Ubicación: segunda pulsación mientras busca | No hace nada y no pide otra posición | Pendiente |
| Botón de ubicación (componente): rellena la ciudad | Con una ciudad devuelta, el campo "Ciudad" la muestra, sustituyendo lo que hubiera | Pendiente |
| Botón de ubicación (componente): mientras busca | Está desactivado y muestra el indicador de carga | Pendiente |
| Botón de ubicación (componente): sin ciudad | Si devuelve `null`, la ciudad escrita se queda como estaba | Pendiente |
| Service worker solo en la web (build web) | El index.html ya no tiene el script de registro, y el service worker se sigue registrando al abrir la app en el navegador | Pendiente |
| Service worker en la app nativa | No se registra ningún service worker (comprobado en el emulador) | Pendiente |
| Proyecto Android generado | `npx cap add android` crea android/ con el nombre "CueBooking", y android/ no aparece en `git status` | Pendiente |
| Permisos en el AndroidManifest | Tiene ACCESS_COARSE_LOCATION y ACCESS_FINE_LOCATION | Pendiente |
| Iconos de la app nativa | El lanzador del emulador muestra el icono de CueBooking | Pendiente |
| App nativa: arrancar e iniciar sesión (emulador) | Se abre sin errores, muestra el login, y con el usuario de prueba entra al listado de eventos | Pendiente |
| App nativa: tabs, eventos y propuestas (emulador) | Los tabs, el detalle, los formularios y el botón atrás se comportan como en la web | Pendiente |
| App nativa: aviso de sin conexión (emulador) | Con el modo avión sale la franja de aviso, y desaparece al volver la conexión | Pendiente |
| Botón de ubicación en el navegador: ciudad correcta | Pregunta el permiso del navegador, rellena la ciudad y se puede editar | Pendiente |
| Botón de ubicación en el navegador: cambio en el formulario | Tras rellenar la ciudad, salir pregunta "¿Descartar los cambios?" | Pendiente |
| Botón de ubicación en el navegador: errores | Permiso denegado, posición no disponible, tiempo agotado, consulta fallida y sin ciudad dan cada uno su mensaje, y la ciudad no cambia | Pendiente |
| Botón de ubicación en el navegador: indicador de carga | Mientras busca, el botón está desactivado con el indicador y no se puede pulsar dos veces | Pendiente |
| Crear y editar eventos sin usar el botón (navegador) | Se puede crear y editar un evento escribiendo la ciudad, como antes | Pendiente |
| Botón de ubicación en el crear y en el editar (navegador) | El botón está en los dos formularios | Pendiente |
| Ubicación en el emulador: permiso la primera vez | Con `adb emu geo fix` en Alicante, al pulsar sale el diálogo de permisos de Android; al permitir se rellena la ciudad | Pendiente |
| Ubicación en el emulador: ya concedido | La segunda vez rellena la ciudad sin volver a preguntar | Pendiente |
| Ubicación en el emulador: permiso denegado | Al denegar, sale "No has dado permiso para usar la ubicación. Escribe la ciudad a mano" y la ciudad no cambia | Pendiente |
| Ubicación en el emulador: "no volver a preguntar" | Pulsar el botón otra vez da el mismo aviso, sin diálogo | Pendiente |
| Ubicación en el emulador: GPS apagado | Sale "No se ha podido obtener tu ubicación" a los 10 segundos como mucho | Pendiente |
| Ubicación en el emulador: sin conexión con el permiso concedido | Sale "No se ha podido obtener la ciudad" y la ciudad no cambia | Pendiente |
| Ubicación en el emulador: editar y guardar | Se edita la ciudad rellenada y se guarda el evento con ella | Pendiente |
| Lint, tests y build | `npm run lint`, `npm run test:unit` y `npm run build` sin errores | Pendiente |
