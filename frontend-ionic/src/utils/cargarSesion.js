import { ERROR_CONEXION } from '@/composables/useFormularioLogin.js';

// Tiempo máximo de espera al recuperar la sesión guardada al abrir la app
export const TIEMPO_MAXIMO_SESION = 8000;

/**
 * Recupera la sesión guardada con un tiempo máximo. Con una sesión caducada y sin conexión,
 * Supabase reintenta renovar el token sin parar y la app se quedaría en blanco: pasado el
 * tiempo se lanza el error de conexión para mostrar el login. La sesión guardada no se borra,
 * así que se recupera en la siguiente apertura con conexión.
 */
export function cargarSesionConLimite(sesion, milisegundos = TIEMPO_MAXIMO_SESION) {
  let temporizador;
  const limite = new Promise((_, rechazar) => {
    temporizador = setTimeout(() => rechazar(new Error(ERROR_CONEXION)), milisegundos);
  });
  return Promise.race([sesion.cargarSesion(), limite]).finally(() => clearTimeout(temporizador));
}
