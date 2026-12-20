# Iteración 13 - Detalle, crear, editar y eliminar eventos

## SPEC

### Objetivo

Poder ver el detalle de un evento, y que los organizadores puedan crear, editar y eliminar sus eventos desde el móvil, con formularios pensados para el teclado virtual, confirmación antes de borrar y mensajes con toasts y alerts. Al volver al listado se tienen que ver los cambios.

### Requisitos

- La pantalla /eventos/:id (la que era provisional en la iteración 12) muestra el evento completo: título, fecha y hora (dd/mm/aaaa hh:mm), ciudad, lugar, género, presupuesto (en euros), descripción y estado (Abierto, Cerrado o Completado). Los campos que no tiene (lugar, género, descripción y presupuesto) salen como "Sin indicar".
- Mientras se carga el evento se muestra un indicador de carga. Si el evento no existe sale "Evento no encontrado" y si falla la carga sale "No se ha podido cargar el evento" con un botón "Reintentar". En los dos casos se puede volver al listado con el botón atrás.
- En la cabecera del detalle hay dos botones con icono, uno para editar y otro para eliminar. Solo los ve el organizador del evento, y no los ven los DJs ni otros organizadores.
- Crear un evento:
  - en el listado hay un botón flotante con un "+" que solo ven los organizadores. Abre /eventos/nuevo.
  - en el formulario se pide título, descripción, fecha y hora, ciudad, lugar, género y presupuesto. El título, la fecha y la ciudad son obligatorios y el resto son opcionales.
  - el título, la ciudad y el lugar son de texto, la descripción es un área de texto, el género es un selector con los géneros del backend, la fecha y la hora se eligen con un selector de fecha y el presupuesto es un campo numérico que abre el teclado de números con decimales
  - al pulsar "Intro" en un campo de texto se pasa al siguiente campo
  - se valida antes de enviar: título y ciudad no pueden estar vacíos, la fecha es obligatoria y tiene que ser futura, y el presupuesto no puede ser negativo. Los errores salen debajo de cada campo y no se llama al backend.
  - mientras se envía, el botón "Guardar" está desactivado y muestra un indicador de carga
  - si el backend devuelve un error (de validación o de permisos), sale en un toast y se queda en el formulario con lo escrito
  - si va bien, sale un toast "Evento creado" y se abre el detalle del nuevo evento. El botón atrás desde ese detalle lleva al listado, no al formulario.
- Editar un evento:
  - el botón de editar abre /eventos/:id/editar, con el mismo formulario relleno con los datos del evento y un campo más, el estado (Abierto, Cerrado o Completado)
  - las mismas validaciones que al crear, salvo que si no se cambia la fecha no se exige que sea futura, para poder cambiar el estado de un evento que ya ha pasado
  - solo se envían al backend los campos que han cambiado. Si no se ha cambiado nada, "Guardar" vuelve al detalle sin llamar al backend.
  - si va bien, sale un toast "Evento actualizado" y se vuelve al detalle, que ya muestra los datos nuevos
  - el botón atrás de la cabecera o el del sistema, con cambios sin guardar, pide confirmación con un alert "¿Descartar los cambios?" con "Seguir editando" y "Descartar". Sin cambios, vuelve directamente. Lo mismo se hace al crear si se ha escrito algo.
  - si el evento no es del usuario, o no existe, no se abre el formulario
- Eliminar un evento:
  - el botón de eliminar abre un alert "¿Eliminar el evento?" con el título del evento y los botones "Cancelar" y "Eliminar". "Cancelar" no hace nada y se sigue en el detalle.
  - al confirmar, el botón queda cargando hasta que responde. Si va bien, sale un toast "Evento eliminado" y se vuelve al listado, sin que el botón atrás lleve otra vez al detalle del evento que ya no existe.
  - si el backend devuelve un error, sale en un toast y se sigue en el detalle
- Permisos:
  - /eventos/nuevo solo se abre con un organizador. Un DJ que escriba esa ruta es llevado al listado.
  - /eventos/:id/editar solo se abre con el organizador del evento. Si no lo es, es llevado al detalle.
  - los botones ocultos son solo de interfaz: los permisos los sigue comprobando el backend, y si falla se muestra su mensaje.
- Coherencia entre pantallas:
  - al crear, editar o eliminar un evento, el listado se vuelve a cargar desde la primera página la próxima vez que se muestra. Así, al volver se ve el evento nuevo, el modificado o sin el eliminado.
  - si no se ha hecho ningún cambio, el listado se queda como estaba, con sus páginas y su posición, como en la iteración 12.
  - al volver al detalle después de editar se ven los datos nuevos, y al volver de /eventos/:id/editar sin guardar, los de antes.

### Requisitos técnicos

- La validación del formulario es `validarFormularioEvento` de la capa de servicios, sin cambios, y los datos se envían con crearEvento, modificarEvento y eliminarEvento de eventos.js.

### Fuera de alcance

- Propuestas de los DJs a un evento.
- Búsqueda y filtros.
- Elegir cuántos eventos se cargan en el listado.

## PLAN

1. Store `eventos` (stores/eventos.js), ampliado con lo de frontend-vue (cargarEvento, crearEvento, modificarEvento y eliminarEvento):
   - estado nuevo: `evento` (el del detalle), `cargandoEvento`, `errorEvento` y `listadoDesactualizado` (false al empezar)
   - `cargarEvento(id)`: vacía `evento`, pone `cargandoEvento` y llama a `obtenerEvento`. Si falla, `errorEvento` con el mensaje del servicio ("Evento no encontrado") o "No se ha podido cargar el evento" si es un fallo de conexión. Usa un contador de peticiones, como `cargarPrimera`, para ignorar la respuesta si se ha pedido otro evento mientras tanto.
   - `crearEvento(datos)`: llama al servicio, marca `listadoDesactualizado` y devuelve el evento creado. Si falla, lanza el error para que la pantalla muestre su mensaje.
   - `modificarEvento(id, datos)`: llama al servicio, sustituye `evento` por el modificado (conservando sus propuestas) y marca `listadoDesactualizado`. Si falla, lanza el error.
   - `eliminarEvento(id)`: llama al servicio, vacía `evento` y marca `listadoDesactualizado`. Si falla, lanza el error.
   - `cargarPrimera()` pone `listadoDesactualizado` a false al empezar. Así el listado solo se vuelve a cargar una vez por cambio.
2. Composable `composables/useFormularioEvento.js`, como `useFormularioLogin`, para que la lógica se pueda probar sin Ionic:
   - recibe el evento inicial (o nada al crear) y tiene los campos del formulario, con la fecha como texto ISO que devuelve `ion-datetime`
   - `enviar()` valida con `validarFormularioEvento` (con `exigirFechaFutura` en false si la fecha no ha cambiado) y rellena `errores` por campo. Si no hay errores, devuelve los datos para el backend: textos recortados, vacíos como `null`, la fecha en ISO y el presupuesto como número. Al editar devuelve solo los campos distintos de los iniciales, y si no hay ninguno, un objeto vacío.
   - `hayCambios`: si algún campo es distinto del inicial (al crear, si hay algo escrito). Se usa para el alert de descartar.
3. Componente `components/FormularioEvento.vue`, para crear y editar, con `ion-input` (título, ciudad y lugar, con `enterkeyhint="next"` y paso al siguiente campo con Intro), `ion-textarea` (descripción), `ion-select` (género, con los géneros de `GENEROS`), `ion-datetime-button` con un `ion-modal` y un `ion-datetime` (fecha y hora, con `min` de ahora al crear), `ion-input` con `type="number"` e `inputmode="decimal"` (presupuesto) y, solo al editar, otro `ion-select` con el estado. Los errores salen debajo de cada campo con la propiedad `error-text` del `ion-input`. El botón "Guardar" se desactiva y muestra un `ion-spinner` mientras se envía. Emite `guardar` con los datos, y la pantalla que lo usa llama al store y muestra el toast si falla.
4. `pages/DetalleEventoPage.vue` real:
   - recibe el id de la ruta y llama a `cargarEvento` en `onIonViewWillEnter` si el evento del store no es ese. Así al volver de editar se ve el evento ya actualizado, sin volver a pedirlo.
   - estados: spinner, error con "Reintentar" y el evento con una `ion-list` con sus campos ("Sin indicar" si no tiene alguno) y el estado como `ion-badge`
   - en la cabecera, solo si `evento.organizador_id` es el usuario con sesión, los botones de editar (`create-outline`) y eliminar (`trash-outline`)
   - eliminar abre un `ion-alert` con "Cancelar" y "Eliminar". Al confirmar llama al store, muestra el toast "Evento eliminado" y vuelve al listado reemplazando la pantalla del detalle. Si falla, toast con el mensaje y se queda en el detalle.
5. `pages/NuevoEventoPage.vue` y `pages/EditarEventoPage.vue`, con el formulario:
   - nuevo: al guardar, `crearEvento`, toast "Evento creado" y se abre el detalle del evento nuevo reemplazando el formulario en la pila (`navigate` con la acción `replace`), para que atrás lleve al listado
   - editar: carga el evento si no está en el store y, si no existe o no es del usuario, redirige al detalle. Al guardar, si no hay cambios vuelve sin llamar al backend; si los hay, `modificarEvento`, toast "Evento actualizado" y vuelve al detalle.
   - descartar cambios: botón atrás propio en la cabecera y `onBeforeRouteLeave` (para el botón atrás del sistema y el del navegador). Si `hayCambios` y no se acaba de guardar, se cancela la navegación y sale el `ion-alert` "¿Descartar los cambios?" con "Seguir editando" y "Descartar". Al descartar se vuelve a navegar saltando la comprobación.
6. Router: rutas `/eventos/nuevo` (antes que `/eventos/:id`) y `/eventos/:id/editar`, privadas. La guarda de `/eventos/nuevo` lleva a `/eventos` si el usuario no es organizador. La de editar comprueba solo que haya sesión, porque saber si el evento es suyo necesita cargarlo, y eso lo hace la pantalla (paso 5).
7. `pages/EventosPage.vue`:
   - botón flotante `ion-fab` con `add` (`slot="fixed"`), solo si `sesion.esOrganizador`, que abre `/eventos/nuevo`
   - `onIonViewWillEnter`: si `listadoDesactualizado`, llama a `cargarPrimera()` (con el spinner de carga inicial) y se sube al principio de la lista. Si no, no hace nada, para conservar páginas y posición.
8. Tests con Vitest (servicios simulados):
   - eventos.spec.js (store): cargarEvento (bien, no encontrado, fallo, respuestas desordenadas), crearEvento, modificarEvento y eliminarEvento (bien y con error, y que marcan el listado como desactualizado solo si van bien), y que `cargarPrimera` lo desmarca
   - useFormularioEvento.spec.js: errores de cada campo, fecha futura al crear y no al editar sin cambiar la fecha, datos limpios al crear, solo los cambios al editar, sin cambios y `hayCambios`
   - router.spec.js: /eventos/nuevo con organizador, con DJ y sin sesión, y /eventos/:id/editar sin sesión
9. Probar a mano en el navegador con el backend real, con el organizador y el DJ de prueba: crear (con errores de validación y bien), ver el detalle, editar (con y sin cambios, cambiando el estado, descartando cambios), eliminar (cancelando y confirmando), comprobar el listado al volver y los botones ocultos y las rutas con el DJ. Los fallos del backend se simulan interceptando las peticiones desde la consola, como en las iteraciones anteriores. Los eventos creados en las pruebas se borran al terminar.

