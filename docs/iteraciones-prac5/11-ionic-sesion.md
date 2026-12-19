# Iteración 11 - Proyecto Ionic y sesión

## SPEC

### Objetivo

Crear el proyecto de la app móvil con Ionic para Vue, conectarlo al backend de Supabase y permitir iniciar y cerrar la sesión con una navegación de app móvil: sin sesión solo se ve el login, las pantallas privadas no se abren sin sesión y el botón atrás no lleva a pantallas a las que ya no se debería volver.

### Requisitos

- Dos pantallas:
  - Login (/login): solo accesible sin sesión.
  - Eventos (/eventos): solo accesible con sesión. En esta iteración es una pantalla mínima con el título "Eventos" y el texto "Aquí irá el listado de eventos". El listado real se hace en la iteración 12.
- La pantalla de login es la inicial si no hay sesión. Solo tiene el título de la app y el formulario, sin cabecera de navegación ni botón atrás.
- Formulario de login con email y contraseña:
  - el email usa un campo de tipo email, para que el móvil muestre el teclado con la @, sin mayúscula inicial ni autocorrección
  - la contraseña tiene un botón para mostrarla u ocultarla
  - al pulsar "Intro" en el email, el foco pasa a la contraseña; al pulsarlo en la contraseña, se envía el formulario
- Validar el formulario en el cliente antes de enviarlo:
  - email obligatorio y con formato de email válido
  - contraseña obligatoria y con al menos 6 caracteres
  - los errores se muestran debajo de cada campo al pulsar "Iniciar sesión" y no se llama al backend
  - una vez mostrado un error, se vuelve a comprobar el campo al escribir y desaparece en cuanto es válido
- Mientras se envía el login, el botón muestra que está cargando y está desactivado, para que no se pueda enviar dos veces.
- Si el email o la contraseña son incorrectos, sale un toast con "Email o contraseña incorrectos", el usuario sigue en el login con el email escrito y la contraseña se borra.
- Si no se puede conectar con el servidor, sale un toast con "No se ha podido conectar con el servidor" y se conservan los dos campos para poder reintentar.
- Si el login es correcto, se va al listado de eventos. El login se reemplaza en la pila de navegación, de modo que el botón atrás (del navegador o del sistema) no vuelve al login.
- Al abrir la app con una sesión guardada, se va directamente al listado sin que se vea el login. Al recargar la página, la sesión se mantiene.
- Si se intenta abrir una pantalla privada sin sesión, por ejemplo escribiendo /eventos en el navegador, se redirige al login.
- Si un usuario con la sesión iniciada entra en el login, se le lleva al listado.
- La ruta / lleva al listado con sesión y al login sin ella. Una ruta que no existe lleva a /.
- La cabecera del listado muestra el título "Eventos" y un botón con el icono de cerrar sesión. Debajo se muestran el nombre del usuario y su rol (Organizador o DJ), que se obtienen de su perfil.
- Al pulsar el icono de cerrar sesión:
  - se cierra la sesión y se va al login reemplazando la pila, de modo que el botón atrás no vuelve al listado
  - después, escribir /eventos en el navegador redirige al login
  - si falla el cierre de sesión, sale un toast con el error y la sesión se mantiene
  - no pide confirmación, porque se puede volver a entrar sin perder datos
- En el listado, el botón atrás no lleva nunca al login.
- Si tras un login correcto falla la carga del perfil, o si al abrir la app con sesión guardada falla, se cierra la sesión, sale el error en un toast y se queda en el login.
- Se usan los dos usuarios de prueba de las prácticas anteriores, un organizador y un DJ. En el README se explica cómo crearlos.

### Requisitos técnicos

- El estado de la sesión se guarda en un store de Pinia, reutilizado del frontend de Vue con los cambios mínimos. Las pantallas y las guardas del router leen la sesión de ese store.
- La validación del login es una función independiente de los componentes.

### Fuera de alcance

- Listado, detalle, creación, edición y borrado de eventos (iteraciones 12 y 13).
- Registro, edición del perfil y recuperar la contraseña.
