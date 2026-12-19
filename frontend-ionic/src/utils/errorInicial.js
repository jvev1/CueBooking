// Error al recuperar la sesión guardada al abrir la app (por ejemplo, si falla el perfil).
// main.js lo guarda antes de mostrar nada y la pantalla de login lo muestra en un toast.
let mensaje = '';

export function guardarErrorInicial(texto) {
  mensaje = texto;
}

/** Devuelve el error guardado y lo borra, para que solo se muestre una vez. */
export function tomarErrorInicial() {
  const texto = mensaje;
  mensaje = '';
  return texto;
}
