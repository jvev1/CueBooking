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
| Ciudad: redondeo de coordenadas | La URL lleva latitud y longitud con 2 decimales y `localityLanguage=es` | OK |
| Ciudad: respuesta con `city` | Devuelve `city` | OK |
| Ciudad: `city` vacío | Devuelve `locality` | OK |
| Ciudad: sin `city` ni `locality` | Devuelve `null` | OK |
| Ciudad: falla la red | Lanza el error | OK |
| Ciudad: el servicio responde con error HTTP | Lanza el error | OK |
| Ubicación (navegador): todo correcto | Devuelve la ciudad y no avisa de ningún error | OK |
| Ubicación (navegador): permiso denegado (código 1) | Avisa "No has dado permiso para usar la ubicación. Escribe la ciudad a mano" y devuelve `null` | OK |
| Ubicación (navegador): posición no disponible (código 2) | Avisa "No se ha podido obtener tu ubicación" y devuelve `null` | OK |
| Ubicación (navegador): tiempo agotado (código 3) | Avisa "No se ha podido obtener tu ubicación" y devuelve `null` | OK |
| Ubicación (navegador): la posición se pide con 10 segundos y sin alta precisión | `getCurrentPosition` se llama con `enableHighAccuracy: false` y `timeout: 10000` | OK, pero cambiado: primero aproximada con 4 s y luego GPS con 6 s (ver correcciones manuales) |
| Ubicación (navegador): falla la consulta de la ciudad | Avisa "No se ha podido obtener la ciudad" y devuelve `null` | OK |
| Ubicación (navegador): el servicio no devuelve ciudad | Avisa "No se ha podido determinar la ciudad" y devuelve `null` | OK |
| Ubicación (navegador): no se piden los permisos a mano | No se llama a `checkPermissions` ni a `requestPermissions` | OK |
| Ubicación (nativa): permiso ya concedido | No pide el permiso y devuelve la ciudad | OK |
| Ubicación (nativa): permiso en "prompt" que se concede | Lo pide con `requestPermissions` y devuelve la ciudad | OK |
| Ubicación (nativa): permiso en "prompt" que se deniega | Avisa del permiso denegado, no pide la posición y devuelve `null` | OK |
| Ubicación (nativa): permiso denegado | Avisa del permiso denegado sin volver a pedirlo y devuelve `null` | OK |
| Ubicación: estado `buscando` | Es verdadero mientras busca y falso al terminar, con éxito o con error | OK |
| Ubicación: segunda pulsación mientras busca | No hace nada y no pide otra posición | OK |
| Botón de ubicación (componente): rellena la ciudad | Con una ciudad devuelta, el campo "Ciudad" la muestra, sustituyendo lo que hubiera | OK |
| Botón de ubicación (componente): mientras busca | Está desactivado y muestra el indicador de carga | OK |
| Botón de ubicación (componente): sin ciudad | Si devuelve `null`, la ciudad escrita se queda como estaba | OK |
| Service worker solo en la web (build web) | El index.html ya no tiene el script de registro, y el service worker se sigue registrando al abrir la app en el navegador | OK |
| Service worker en la app nativa | No se registra ningún service worker (comprobado en el emulador) | OK |
| Proyecto Android generado | `npx cap add android` crea android/ con el nombre "CueBooking", y android/ no aparece en `git status` | OK |
| Permisos en el AndroidManifest | Tiene ACCESS_COARSE_LOCATION y ACCESS_FINE_LOCATION | OK |
| Iconos de la app nativa | El lanzador del emulador muestra el icono de CueBooking | OK |
| App nativa: arrancar e iniciar sesión (emulador) | Se abre sin errores, muestra el login, y con el usuario de prueba entra al listado de eventos | OK |
| App nativa: tabs, eventos y propuestas (emulador) | Los tabs, el detalle, los formularios y el botón atrás se comportan como en la web | OK (detalle y propuestas; el formulario de crear con el botón) |
| App nativa: aviso de sin conexión (emulador) | Con el modo avión sale la franja de aviso, y desaparece al volver la conexión | OK |
| Botón de ubicación en el navegador: ciudad correcta | Pregunta el permiso del navegador, rellena la ciudad y se puede editar | OK |
| Botón de ubicación en el navegador: cambio en el formulario | Tras rellenar la ciudad, salir pregunta "¿Descartar los cambios?" | OK |
| Botón de ubicación en el navegador: errores | Permiso denegado, posición no disponible, tiempo agotado, consulta fallida y sin ciudad dan cada uno su mensaje, y la ciudad no cambia | OK |
| Botón de ubicación en el navegador: indicador de carga | Mientras busca, el botón está desactivado con el indicador y no se puede pulsar dos veces | OK |
| Crear y editar eventos sin usar el botón (navegador) | Se puede crear y editar un evento escribiendo la ciudad, como antes | OK |
| Botón de ubicación en el crear y en el editar (navegador) | El botón está en los dos formularios | OK |
| Ubicación en el emulador: permiso la primera vez | Con `adb emu geo fix` en Alicante, al pulsar sale el diálogo de permisos de Android; al permitir se rellena la ciudad | OK |
| Ubicación en el emulador: ya concedido | La segunda vez rellena la ciudad sin volver a preguntar | OK |
| Ubicación en el emulador: permiso denegado | Al denegar, sale "No has dado permiso para usar la ubicación. Escribe la ciudad a mano" y la ciudad no cambia | OK |
| Ubicación en el emulador: "no volver a preguntar" | Pulsar el botón otra vez da el mismo aviso, sin diálogo | OK |
| Ubicación en el emulador: GPS apagado | Sale "No se ha podido obtener tu ubicación" a los 10 segundos como mucho | OK |
| Ubicación en el emulador: sin conexión con el permiso concedido | Sale "No se ha podido obtener la ciudad" y la ciudad no cambia | OK |
| Ubicación en el emulador: editar y guardar | Se edita la ciudad rellenada y se guarda el evento con ella | OK, pero en el navegador: en el emulador el organizador de prueba no tiene eventos propios, así que se creó un evento de prueba, se editó la ciudad con el botón, se guardó y se borró |
| Lint, tests y build | `npm run lint`, `npm run test:unit` y `npm run build` sin errores | OK |

### Herramienta usada

- Herramienta: Claude Code
- Modelo: Claude Opus 5.5
- Tipo: modelo en la nube

### Uso realizado
- ayuda con el documento de la iteración (PLAN y TEST_PLAN)
- ayuda con el código

### Prompt importante 1
Lee la SPEC de docs/iteraciones-prac5/16-capacitor.md y el código de frontend-ionic/ . Redacta un PLAN de pasos numerados con el formato de la iteración 15. Señala los casos difíciles: los permisos distintos en nativo y en navegador, los cuatro errores con su mensaje, el service worker solo en la web, el timeout de 10 segundos y que el formulario no dependa del botón. No escribas código todavía.

### Decisión del estudiante:
Acepté el PLAN de 9 pasos, porque cubre los requisitos de la SPEC.

### Correcciones manuales
En el emulador, la ubicación aproximada daba timeout a los 10 s y la ciudad no se rellenaba. Ahora useUbicacion.js pide primero la aproximada con 4 s y, si no llega, el GPS con 6 s. El máximo sigue siendo 10 s.

## COMMITS RELACIONADOS

c3b6db63b6c3d3373e59fa245fab06d3758b047d - spec it16
f3edf4e947fb4abf5c8687906297de54bcc8ff13 - plan it16
b0623b7e0a4999c70f7d02410fa67dd92b850e54 - test plan it16
c88f7a9f6d6bf9fc558126749e85f48db609195c - capacitor y proyecto android
3073a5e35e73ec3bd1ee030f6ad2fbe54f2eebb4 - service worker solo en la web
3b3c9cf85a223c23d15f103a43f51aa3adb667b7 - obtener la ciudad por coordenadas
03f13cf974490bd38cdd418b4e74d15fa876256c - composable de ubicacion
1cf4bf5c63931e6ea4f80e8a5abf8c4b7bfe94ce - boton de ubicacion en el formulario
c65958de8452a5afd3af0f6a355311a32ad32a18 - doc it16
