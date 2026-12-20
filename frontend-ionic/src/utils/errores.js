// Mensaje que se muestra cuando no llega respuesta del servidor
export const ERROR_CONEXION = 'No se ha podido conectar con el servidor';

/**
 * Texto del error de un servicio para mostrarlo al usuario. Los mensajes de validación y de
 * permisos del backend ya están en español, pero un fallo de red llega con el texto del
 * navegador ("Failed to fetch"), que se cambia por uno fijo.
 */
export function mensajeDeError(error) {
  const mensaje = error?.message ?? '';
  if (!mensaje || /failed to fetch|network|load failed|fetch failed/i.test(mensaje)) return ERROR_CONEXION;
  return mensaje;
}
