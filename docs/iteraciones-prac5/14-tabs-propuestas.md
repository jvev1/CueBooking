# Iteración 14 - Tabs y propuestas

## SPEC

### Objetivo

Añadir una segunda sección a la app, las propuestas, con navegación por tabs. Un DJ puede ver las propuestas que ha enviado, enviar una nueva y retirarla. Un organizador ve las propuestas que han recibido sus eventos. Cada tab tiene su propia navegación y el botón atrás tiene que ser coherente dentro de cada una.

### Requisitos

- La app tiene una barra de tabs abajo con dos tabs, "Eventos" y "Propuestas", cada una con su icono. Se ve en todas las pantallas menos en el login.
- El tab "Eventos" tiene lo que ya había (listado, detalle, crear y editar). Sus rutas no cambian.
- Cada tab tiene su propia pila de pantallas. Si se está en el detalle de un evento, se cambia a "Propuestas" y se vuelve a "Eventos", se sigue en el detalle. Al pulsar el tab que ya está activo se vuelve a su primera pantalla. El botón atrás solo vuelve por la pila del tab en el que se está.
- La pantalla del tab "Propuestas" (/propuestas) depende del rol:
  - un DJ ve "Mis propuestas": las que ha enviado, de la más reciente a la más antigua. Cada una muestra el título del evento, su fecha y ciudad, el precio, la duración, la descripción si la tiene y el estado (Pendiente).
  - un organizador ve "Propuestas recibidas": las de sus eventos, con lo mismo y el nombre del DJ que la envió
- Mientras se carga hay un indicador de carga. Si falla sale "No se han podido cargar las propuestas" con un botón "Reintentar". Si no hay ninguna sale "Todavía no has enviado ninguna propuesta" (DJ) o "Todavía no has recibido ninguna propuesta" (organizador). Se puede actualizar tirando de la lista hacia abajo; si falla, un toast "No se ha podido actualizar el listado" y se mantiene lo que había.
- Enviar una propuesta (solo DJs):
  - el tab tiene un botón flotante "+" que abre /propuestas/nueva
  - el formulario pide el evento, el precio, la duración en minutos y una descripción. El evento y el precio y la duración son obligatorios, y la descripción es opcional.
  - el evento se elige en un selector con los eventos abiertos y con fecha futura, a los que el DJ todavía no ha enviado una propuesta, con el título y la fecha. Si no hay ninguno, el formulario lo avisa ("No hay eventos abiertos a los que enviar una propuesta") y no se puede enviar.
  - el precio es un campo numérico con teclado decimal y la duración un campo numérico con teclado de números enteros. Intro pasa al siguiente campo.
  - se valida antes de enviar: el precio no puede estar vacío ni ser negativo y la duración tiene que ser un número entero entre 1 y 720. La descripción no puede pasar de 1000 caracteres. Los errores salen debajo de cada campo y no se llama al backend.
  - mientras se envía, el botón "Enviar propuesta" está desactivado y muestra un indicador de carga
  - si el backend devuelve un error, sale en un toast y se queda en el formulario con lo escrito
  - si va bien, sale un toast "Propuesta enviada" y se vuelve al listado de propuestas, que ya muestra la nueva
  - al salir con algo escrito, sea con el botón atrás de la cabecera o con el del sistema, pide confirmar con un alert "¿Descartar los cambios?", igual que en los eventos
- Retirar una propuesta (solo DJs): cada propuesta tiene un botón con icono de papelera. Abre un alert "¿Retirar la propuesta?" con el título del evento y los botones "Cancelar" y "Retirar". Al confirmar, el botón queda cargando, y si va bien sale el toast "Propuesta retirada" y desaparece de la lista. Si falla, sale el error en un toast y la propuesta sigue en la lista.
- El detalle de un evento muestra una sección "Propuestas", solo si el usuario es el organizador del evento (ve todas, con el nombre del DJ) o un DJ (ve solo la suya, si la tiene). Los demás no la ven. Si no hay propuestas que mostrar, sale "Todavía no hay propuestas".
- Permisos:
  - /propuestas/nueva solo se abre con un DJ. Un organizador que escriba esa ruta es llevado a /propuestas.
  - el botón "+" y los botones de retirar solo los ven los DJs, y solo en sus propuestas. Los permisos los sigue comprobando el backend.
- Coherencia entre pantallas:
  - al enviar o retirar una propuesta, el listado de propuestas se vuelve a cargar la próxima vez que se muestra
  - lo mismo en el detalle del evento: si se enviaron o retiraron propuestas mientras estaba abierto en el otro tab, al volver a mostrarse se vuelve a cargar y se ven las propuestas actualizadas
  - al cerrar sesión y entrar con otro usuario no se ve ninguna propuesta del anterior, ni mientras carga
  - si no se ha hecho ningún cambio, las pantallas se quedan como estaban

### Requisitos técnicos

- Las rutas de los tabs se definen como hijas de una página `TabsPage` con `ion-tabs`, `ion-router-outlet` y `ion-tab-bar`. Las rutas /eventos/... se mantienen.
- El formulario de la propuesta usa `validarFormularioPropuesta` de la capa de servicios, sin cambios, y la guarda de `useDescartarCambios` de la iteración 13.

### Fuera de alcance

- Aceptar o rechazar propuestas y editar una propuesta enviada.
- Enviar una propuesta desde el detalle de un evento.
- Paginación del listado de propuestas.
- Ver el perfil de un DJ.
