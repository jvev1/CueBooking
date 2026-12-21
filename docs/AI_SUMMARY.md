# AI_SUMMARY

## Herramientas usadas

- Claude Code (modelo Claude Opus 5.5)

## Uso principal
- Práctica 5 (iteraciones 11 a 17): frontend con Ionic para Vue, listado y detalle de eventos, pestañas con propuestas, PWA, app Android con Capacitor y notificaciones push.
- Configuración de vite-plugin-pwa, del service worker con push (`injectManifest`) y de Capacitor con el plugin de geolocalización.
- Migración y función SQL de las suscripciones push, y la Edge Function de Supabase que envía el aviso.
- Ayuda con los comandos para desplegar la función, guardar los secretos y crear el webhook, y con las pruebas en el navegador y en el emulador de Android.

- Planificación de las iteraciones y del trabajo: ayuda con el PLAN y el TEST_PLAN de cada iteración a partir del SPEC.
- Creación del esqueleto del proyecto.
- Migraciones SQL de las tablas perfiles, eventos y propuestas, con sus políticas RLS.
- Generación del código de la capa de servicios (auth, perfiles, eventos, propuestas y validaciones), paso a paso según el PLAN.
- Generación de los tests automáticos con Vitest.
- Encontrar errores.
- Explicar decisiones de la IA que no se entendían.

## Partes modificadas manualmente
- Práctica 5: la suscripción push no se guarda con un upsert directo, sino con la función `guardar_suscripcion` (`security definer`), porque RLS no deja que una suscripción pase a otro usuario en el mismo dispositivo.
- El interruptor de avisos se sacó a un componente (`AvisosPush.vue`) y se muestra aunque el organizador no tenga propuestas.
- El service worker no se registra dentro de la app de Capacitor, solo en la web.
- La ubicación tarda en el emulador, así que se añadió un segundo intento con el GPS cuando falla la aproximada.
- El webhook de Supabase se creó a mano en el panel y la función se protege con una cabecera secreta.
- Las pruebas de push se hicieron con el build en `localhost` (`adb reverse`), no en Netlify, para no escribir las credenciales de prueba en el sitio desplegado.
- Se quitaron del TEST_PLAN de la it17 los casos que no se llegaron a probar, para que cada `OK` sea real.

- Configuración de Supabase.
- Revisión del alcance de las iteraciones para que no se añadieran funcionalidades fuera de lo necesario.
- El campo genero de eventos pasó de texto libre a una lista cerrada de valores.
- Los tests de eventos se reorganizaron en bloques por usuario, con un login por bloque, para no superar el límite de peticiones de Supabase Auth.
- La comprobación del género, repetida en dos validaciones, se sacó a una función común validarGenero.
- El test de búsqueda "sin parámetros usa la página 1 y tamaño 10" era flojo y se cambió para comprobar que llegan exactamente 10 eventos.
- El check de estado de propuestas se redujo a solo 'pendiente', porque aceptar o rechazar está fuera de alcance.
- En los tests de propuestas, un "test" que solo preparaba datos se movió al beforeAll.
- En la iteración 05 la IA copió los servicios en el frontend. En la 06 se cambió para usar directamente la capa de servicios de la práctica 1, porque el frontend está en el mismo repositorio y con las copias cada cambio había que hacerlo dos veces.
- Si fallaba obtenerPerfil después de un login correcto, la sesión de Supabase quedaba iniciada pero la cabecera mostraba "Iniciar sesión". Se cierra la sesión y se lanza el error.
- Al cambiar de página el listado vuelve arriba.
- Los calendarios no dejan elegir fechas pasadas al crear un evento, ni un "hasta" anterior a "desde" en la búsqueda.

## Problemas encontrados con la IA
- En la práctica 5 daba por probado lo que solo estaba comprobado con tests unitarios; hubo que repetirlo en el navegador y en el emulador.
- Propuso un upsert que RLS bloquea con usuarios distintos y no lo notó hasta revisar las políticas.
- Los permisos (ubicación y notificaciones) se probaron a mano en el emulador, porque los tests no los cubren.

- Propuso inicialmente una estructura de documentación que no seguía el formato SDD de la asignatura. Se corrigió al proporcionarle el documento de la metodología.
- Tiende a hacerlo todo de una vez; hubo que pedirle que fuera paso a paso para poder revisar cada parte.
- A veces añade cosas que no se le piden. Hay que revisar cada cambio y decidir si se queda.
- Generó tests que pasan pero prueban poco.
- Copió la capa de servicios en el frontend cuando se podía reutilizar la del backend.
- Añade cosas que no están en el PLAN; hay que revisarlas y decidir si se quedan.

## Valoración personal
- Es una herramienta muy potente pero si la sabes utilizar bien, en caso contrario se puede convertir en un obstáculo para el desarrollo.
