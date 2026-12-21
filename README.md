# CueBooking

Aplicación para que organizadores de eventos publiquen fechas y necesidades musicales y los DJs se postulen enviando propuestas de sesión.

- **Backend**: **Supabase** (PostgreSQL + Auth), expuesto mediante una **capa de servicios en JavaScript** (`src/services/`), de forma que el cliente no necesita conocer la API de Supabase.
- **Frontend**: **Vue 3** con Pinia, Vue Router y PrimeVue, en `frontend-vue/`.
- **Frontend parcial en React** (requerimiento adicional): listado y borrado de eventos, en `frontend-react/`.
- **App móvil** con **Ionic para Vue** (práctica 5), en `frontend-ionic/`.

## Estructura

```
docs/                  Documentación del proceso (SDD)
  PROJECT_SPEC.md      Descripción funcional de la aplicación
  ARCHITECTURE.md      Decisiones técnicas, tablas, servicios y frontend
  AI_SUMMARY.md        Resumen del uso de IA
  iterations/          Iteraciones del backend (práctica 1)
  iteraciones-prac4/   Iteraciones del frontend (práctica 4)
  iteraciones-prac5/   Iteraciones de la app móvil (práctica 5)
supabase/migrations/   SQL de tablas y políticas RLS
src/
  supabaseClient.js    Cliente de Supabase
  services/            Capa de servicios (casos de uso)
scripts/               Scripts auxiliares (usuarios y eventos de ejemplo)
tests/                 Pruebas automatizadas del backend (Vitest)
frontend-vue/          Frontend en Vue
frontend-react/        Frontend parcial en React (listado y borrado de eventos)
frontend-ionic/        App móvil con Ionic para Vue
```

## Backend

1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Copiar `.env.example` a `.env` y rellenar los datos del proyecto de Supabase (*Project Settings → API*):
   ```
   SUPABASE_URL=https://<id-proyecto>.supabase.co
   SUPABASE_ANON_KEY=<anon key>
   ```
3. Ejecutar las pruebas:
   ```bash
   npm test
   ```
   Si salta "Request rate limit reached", es el límite de registros de Supabase: hay que esperar unos minutos y volver a lanzarlas.

## Usuarios de prueba

Se crean con:

```bash
node --env-file=.env scripts/crear-usuarios-prueba.js
```

Si ya existen, el script solo comprueba que se puede iniciar sesión con ellos.

| Rol | Email | Contraseña |
|---|---|---|
| Organizador | cuebooking.organizador.prueba@gmail.com | prueba123 |
| DJ | cuebooking.dj.prueba@gmail.com | prueba123 |

## Frontend

1. Instalar dependencias:
   ```bash
   cd frontend-vue
   npm install
   ```
2. Copiar `frontend-vue/.env.example` a `frontend-vue/.env` con los mismos datos de Supabase que el backend:
   ```
   VITE_SUPABASE_URL=https://<id-proyecto>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon key>
   ```
3. Arrancar en modo desarrollo (por defecto en http://localhost:5173):
   ```bash
   npm run dev
   ```
4. Ejecutar las pruebas (no necesitan el backend):
   ```bash
   npm test
   ```
5. Recorrido completo con el backend real (login, crear un evento, buscarlo en el listado, ver el detalle, editarlo, eliminarlo y cerrar la sesión). Necesita el `.env` del frontend y los usuarios de prueba creados; usa el organizador de prueba y borra el evento que crea:
   ```bash
   npm run test:real
   ```

El frontend usa la capa de servicios de `src/services` (alias `@backend`), así que necesita la carpeta `src` de la raíz, pero no su `node_modules`.

## App móvil (Ionic)

1. Instalar dependencias:
   ```bash
   cd frontend-ionic
   npm install
   ```
2. Copiar `frontend-ionic/.env.example` a `frontend-ionic/.env` con los mismos datos de Supabase que el backend:
   ```
   VITE_SUPABASE_URL=https://<id-proyecto>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon key>
   ```
3. Arrancar en modo desarrollo (por defecto en http://localhost:5173). Para abrirla desde un móvil en la misma wifi, añadir `--host` y usar la dirección de red que muestra Vite:
   ```bash
   npm run dev
   npm run dev -- --host
   ```
4. Ejecutar las pruebas (no necesitan el backend):
   ```bash
   npm run test:unit
   ```
5. Iniciar sesión con los usuarios de prueba de la sección anterior.
6. Para probar el listado con scroll infinito hacen falta más de 10 eventos. Este script crea 25 eventos de ejemplo con el organizador de prueba (si ya existen, solo crea los que faltan). Se ejecuta desde la raíz del repositorio:
   ```bash
   node --env-file=.env scripts/crear-eventos-ejemplo.js
   ```

Como en el frontend de Vue, usa la capa de servicios de `src` (alias `@backend`), así que necesita la carpeta `src` de la raíz, pero no su `node_modules`.

### PWA

- El service worker solo se genera con el build, no con `npm run dev`. Para probarla en local: `npm run build` y `npm run preview`.
- Los iconos se regeneran desde `frontend-ionic/public/icon.svg` con `npm run generar-iconos`.
- Despliegue en Netlify: se puede subir la carpeta `dist` a mano (las redirecciones y cabeceras están en `public/_redirects` y `public/_headers`, que Netlify lee también así) o conectar el repositorio, que trae `netlify.toml` (carpeta base `frontend-ionic`). En el panel del hosting hay que definir `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
- URL de despliegue: https://remarkable-narwhal-a6c97e.netlify.app
- Instalar: abrir la URL en Chrome del móvil y pulsar "Instalar aplicación" (en iOS, Compartir > Añadir a pantalla de inicio).

### App Android (Capacitor)

- Requisitos: JDK (el de Android Studio) y Android SDK. `JAVA_HOME` debe apuntar al JDK y `ANDROID_HOME` al SDK.
- La carpeta `android/` no está en el repositorio. Para generarla, desde `frontend-ionic`: `npm install`, `npx cap add android` y `npm run android:preparar` (build, sincronización, permisos de ubicación e iconos).
- Para ejecutarla en un emulador o un móvil: `npm run android:ejecutar` (o abrir `android/` en Android Studio). Si se cambia el código, repetir `npm run android:preparar`.
- Plugin: Geolocation. El botón de ubicación junto a la ciudad del formulario de eventos rellena la ciudad con la posición del dispositivo (la ciudad se consulta a BigDataCloud con las coordenadas redondeadas a 2 decimales). En el emulador se simula con `adb emu geo fix -0.4907 38.3452` (Alicante).
- El service worker no se registra en la app nativa.

### Notificaciones push

- El organizador recibe una notificación cuando un DJ envía una propuesta a uno de sus eventos, aunque no tenga la app abierta. Se activa con el interruptor "Avisos de nuevas propuestas" de la pestaña Propuestas, que pide el permiso del navegador. Al cerrar sesión se borra la suscripción del dispositivo.
- Funciona en la PWA (Chrome en Android o escritorio), no en la app de Capacitor ni en iOS sin instalar la PWA.
- Para desplegarlo:
  - ejecutar `supabase/migrations/20261221_04_push_suscripciones.sql` en el SQL Editor
  - generar un par de claves VAPID (`npx web-push generate-vapid-keys`) y guardar la privada, la pública, `VAPID_SUBJECT` y `WEBHOOK_SECRET` en un archivo con formato `.env` (`supabase/.env.secrets`, que no se sube al repositorio) y subirlos con `npx supabase secrets set --env-file supabase/.env.secrets`
  - desplegar la función con `npx supabase functions deploy notificar-propuesta --no-verify-jwt`
  - crear en Supabase un Database Webhook en INSERT de `propuestas` hacia `https://<proyecto>.supabase.co/functions/v1/notificar-propuesta`, con la cabecera `x-webhook-secret` con el mismo valor que `WEBHOOK_SECRET`
  - definir `VITE_VAPID_PUBLIC_KEY` (la clave pública) en `frontend-ionic/.env.local` y en el hosting
- Para probarlo en un emulador de Android sin HTTPS, `npm run build`, `npm run preview` y `adb reverse tcp:4173 tcp:4173`: Chrome trata `localhost` como un origen seguro.

## Frontend parcial en React

Listado y borrado de eventos con React, usando la misma capa de servicios (`src/services`). Las instrucciones y las diferencias con Vue están en [frontend-react/README.md](frontend-react/README.md). Se instala y se prueba igual que el de Vue (`npm install`, `.env` a partir de `.env.example`, `npm run dev` y `npm test`, dentro de `frontend-react`).

## Documentación SDD

- Iteraciones del backend (práctica 1): `docs/iterations/` (01 a 04).
- Iteraciones del frontend (práctica 4): `docs/iteraciones-prac4/` (05 a 10). Cada una tiene SPEC, PLAN, TEST_PLAN, AI_LOG y COMMITS RELACIONADOS.
- Iteraciones de la app móvil (práctica 5): `docs/iteraciones-prac5/` (11 en adelante), con las mismas secciones.

| Iteración | Contenido |
|---|---|
| 05 | Proyecto Vue y sesión (login y logout) |
| 06 | Listado de eventos con paginación |
| 07 | Detalle, crear, editar y eliminar eventos, y recorrido completo con el backend real |
| 08 | Búsqueda de eventos |
| 09 | Propuestas en el detalle del evento |
| 10 | Listado y borrado de eventos con React |

## Requerimientos adicionales implementados

| Apartado | Dónde |
|---|---|
| Búsqueda integrada con la paginación | Iteración 08. Por ciudad, género y fechas, en el backend (buscarEventos), con los filtros y la página en la URL |
| Navegación mediante un router | Vue Router desde la iteración 05: /, /login, /eventos, /eventos/nuevo, /eventos/:id y /eventos/:id/editar, con la página y los filtros en la URL y atrás/adelante |
| Biblioteca de componentes | PrimeVue (tema Aura) en formularios, mensajes, etiquetas, paginación, calendarios y diálogos de confirmación |
| Gestión de un recurso secundario | Iteración 09. Propuestas en el detalle del evento: listar, enviar y retirar, con validación y permisos |
| Implementación parcial con otro framework | Iteración 10. React en `frontend-react/`: login, listado paginado y borrado de eventos, con la misma capa de servicios |
| App móvil con Capacitor y un plugin del dispositivo | Iteración 16. App Android con Capacitor y el plugin Geolocation: botón de ubicación junto a la ciudad del formulario de eventos |
| Notificaciones push | Iteración 17. Aviso al organizador de las propuestas nuevas con Web Push, un Database Webhook y una Edge Function de Supabase |

## Limitaciones conocidas

- El frontend no tiene registro ni edición del perfil (están en el backend). Para probar la aplicación están los usuarios de prueba.
- La búsqueda por ciudad necesita el nombre entero de la ciudad (sin distinguir mayúsculas); no busca por una parte del nombre ni por título.
- No se puede modificar una propuesta, ni aceptarla o rechazarla.
- Al editar un evento que ya ha pasado, se puede cambiar el estado y los demás datos, pero si se cambia la fecha tiene que ser futura.
- El nombre del DJ de cada propuesta solo lo ve el organizador del evento, y se pide un perfil por DJ.
- El frontend de React solo tiene login, listado y borrado; no tiene router ni biblioteca de componentes, y la página del listado no está en la URL.
- Las pruebas del frontend son automáticas con mocks; el único recorrido con el backend real es `npm run test:real` en `frontend-vue`.
- La app de Capacitor es solo para Android y se ha probado en un emulador. Con el GPS apagado Android muestra su propio aviso para activar la ubicación. La ciudad la da un servicio externo (BigDataCloud), así que sin conexión el botón no puede rellenarla.
- Las notificaciones push solo funcionan en la PWA, y no se ha probado en iOS. La suscripción es de un dispositivo: si no se puede borrar al cerrar sesión (sin conexión), la Edge Function la elimina cuando el servicio push la da por caducada.
- Los tests del backend registran usuarios nuevos: si se lanzan varias veces seguidas, Supabase puede devolver "Request rate limit reached".

## Autor

Juan Vicente Esclapez — Aplicaciones Distribuidas en Internet (UA)
