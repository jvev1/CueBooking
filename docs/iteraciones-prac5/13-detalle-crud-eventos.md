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
