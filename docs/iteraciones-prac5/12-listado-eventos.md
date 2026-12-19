# Iteración 12 - Listado de eventos en móvil

## SPEC

### Objetivo

Cambiar la pantalla provisional de eventos por un listado pensado para móvil: los eventos se cargan de 10 en 10 al llegar al final de la lista, el listado se actualiza tirando hacia abajo y la app indica qué pasa mientras carga, cuando no hay eventos y cuando falla una carga, también la de una página adicional.

### Requisitos

- La pantalla /eventos muestra los eventos ordenados por fecha, del más próximo al más lejano. Los ve cualquier usuario con sesión, sea organizador o DJ.
- Se mantiene la cabecera de la iteración 11 (título "Eventos" y botón de cerrar sesión) y debajo la línea con el nombre y el rol. Se quita el texto "Aquí irá el listado de eventos".
- De cada evento se muestra, en un elemento de la lista:
  - título
  - fecha y hora, en formato dd/mm/aaaa hh:mm
  - ciudad
  - género musical (si tiene)
  - estado (Abierto, Cerrado o Completado), con un color distinto para cada uno
- Al entrar en la pantalla se cargan los 10 primeros eventos. Mientras se cargan, se muestra un indicador de carga en el centro en lugar de la lista.
- Si no hay ningún evento, sale el mensaje "Todavía no hay eventos publicados".
- Si falla la carga, sale el mensaje "No se han podido cargar los eventos" y un botón "Reintentar" que vuelve a pedir los 10 primeros. Este mensaje es distinto del de listado vacío.
- Al acercarse al final de la lista se cargan solos los 10 siguientes y se añaden debajo, sin mover lo que ya se ve. Mientras se cargan, sale un indicador de carga al final de la lista.
- Si al cargar una página llega un evento que ya estaba en la lista, no se añade otra vez.
- Cuando ya se han cargado todos los eventos no se piden más y al final de la lista sale el texto "No hay más eventos". Si hay menos de 10 eventos, sale ese texto directamente, sin indicador de carga.
- Si falla la carga de una página adicional, los eventos ya cargados se mantienen y al final de la lista sale "No se han podido cargar más eventos" con un botón "Reintentar" que vuelve a pedir esa misma página. Hasta que se pulse, no se vuelve a intentar.
- Al tirar de la lista hacia abajo desde arriba, se actualiza el listado:
  - se vuelven a cargar los 10 primeros eventos y sustituyen a los que había, y se puede volver a cargar más hasta el final
  - mientras se actualiza se ve el indicador de actualización, que desaparece al terminar
  - si falla y ya había eventos, se mantienen y sale un toast "No se ha podido actualizar el listado"
  - si falla y no había eventos, se muestra el mensaje de error de la carga inicial
  - si el listado estaba vacío o con error, al actualizar puede pasar a mostrar los eventos
  - si se actualiza mientras se carga una página adicional, se descarta el resultado de esa carga
- Al tocar un evento se abre /eventos/:id, con el botón atrás en la cabecera. En esta iteración es una pantalla mínima con el título "Detalle del evento" y el texto "Aquí irá el detalle del evento". El detalle real se hace en la iteración 13.
- Al volver atrás desde el detalle, el listado está como se dejó: con las mismas páginas cargadas y en la misma posición, sin volver a cargarse.
- /eventos/:id solo se abre con sesión. Sin sesión redirige al login, igual que /eventos.

### Requisitos técnicos

- Si llegan respuestas desordenadas (por ejemplo, al actualizar mientras se carga más), solo se guarda la de la última petición.
- Los eventos se piden al servidor página a página con buscarEventos de eventos.js, sin cambios. No se descargan todos para paginar en el cliente.
- El formato de fecha y de estado se reutiliza de frontend-vue (formato.js).
- El listado usa `ion-list`, `ion-infinite-scroll` y `ion-refresher` de Ionic.

### Fuera de alcance

- Detalle real de un evento, crear, editar y eliminar (iteración 13). El botón de crear evento tampoco aparece todavía.
- Búsqueda y filtros.
- Elegir cuántos eventos se cargan cada vez.
