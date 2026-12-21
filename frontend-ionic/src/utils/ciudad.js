// Servicio gratuito de geocodificación inversa, sin clave y con CORS para el navegador
const URL_GEOCODIFICACION = 'https://api.bigdatacloud.net/data/reverse-geocode-client';

// 2 decimales son unos 1000 metros: suficiente para una ciudad y no se envía la posición exacta
function redondear(coordenada) {
  return coordenada.toFixed(2);
}

/**
 * Pide la ciudad de unas coordenadas. Devuelve su nombre, o null si el servicio no sabe cuál es
 * (por ejemplo en el mar). Si falla la red o el servicio, lanza el error.
 */
export async function obtenerCiudad(latitud, longitud) {
  const parametros = new URLSearchParams({
    latitude: redondear(latitud),
    longitude: redondear(longitud),
    localityLanguage: 'es',
  });
  const respuesta = await fetch(`${URL_GEOCODIFICACION}?${parametros}`);
  if (!respuesta.ok) throw new Error(`Error ${respuesta.status} al consultar la ciudad`);

  const datos = await respuesta.json();
  return datos.city || datos.locality || null;
}
