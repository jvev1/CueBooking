import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { ref } from 'vue';

import { mostrarError } from '@/utils/avisos.js';
import { obtenerCiudad } from '@/utils/ciudad.js';

const ERROR_PERMISO = 'No has dado permiso para usar la ubicación. Escribe la ciudad a mano';
const ERROR_UBICACION = 'No se ha podido obtener tu ubicación';
const ERROR_CIUDAD = 'No se ha podido obtener la ciudad';
const ERROR_SIN_CIUDAD = 'No se ha podido determinar la ciudad';

// Primero la ubicación aproximada (red y wifi), que basta para una ciudad y es la más rápida en un móvil.
// Si no responde (por ejemplo en el emulador, que solo tiene GPS) se prueba con el GPS.
// Entre las dos, 10 segundos como máximo.
const OPCIONES_APROXIMADA = { enableHighAccuracy: false, timeout: 4000 };
const OPCIONES_GPS = { enableHighAccuracy: true, timeout: 6000 };

// Un error de permiso: código 1 en el navegador, o el mensaje del plugin en la app nativa
function esPermisoDenegado(error) {
  return error?.code === 1 || /denied/i.test(error?.message ?? '');
}

async function obtenerPosicion() {
  try {
    return await Geolocation.getCurrentPosition(OPCIONES_APROXIMADA);
  } catch (error) {
    if (esPermisoDenegado(error)) throw error;
    return Geolocation.getCurrentPosition(OPCIONES_GPS);
  }
}

// En la app nativa, comprueba el permiso y lo pide si todavía no se ha decidido
async function permisoConcedido() {
  let permisos = await Geolocation.checkPermissions();
  if (permisos.location === 'prompt' || permisos.location === 'prompt-with-rationale') {
    permisos = await Geolocation.requestPermissions({ permissions: ['location'] });
  }
  return permisos.location === 'granted' || permisos.coarseLocation === 'granted';
}

/**
 * Obtiene la ciudad de la ubicación actual del usuario (Geolocation de Capacitor, que en el navegador
 * usa la geolocalización del propio navegador). Los errores se avisan con un toast y se devuelve null.
 */
export function useUbicacion() {
  const buscando = ref(false);

  async function usarMiUbicacion() {
    if (buscando.value) return null;
    buscando.value = true;
    try {
      // En el navegador el plugin no pide permisos a mano: pregunta el propio navegador al pedir la posición
      if (Capacitor.isNativePlatform() && !(await permisoConcedido())) {
        mostrarError(ERROR_PERMISO);
        return null;
      }

      let posicion;
      try {
        posicion = await obtenerPosicion();
      } catch (error) {
        mostrarError(esPermisoDenegado(error) ? ERROR_PERMISO : ERROR_UBICACION);
        return null;
      }

      let ciudad;
      try {
        ciudad = await obtenerCiudad(posicion.coords.latitude, posicion.coords.longitude);
      } catch {
        mostrarError(ERROR_CIUDAD);
        return null;
      }
      if (!ciudad) {
        mostrarError(ERROR_SIN_CIUDAD);
        return null;
      }
      return ciudad;
    } catch {
      // Por ejemplo, si falla la comprobación de permisos
      mostrarError(ERROR_UBICACION);
      return null;
    } finally {
      buscando.value = false;
    }
  }

  return { buscando, usarMiUbicacion };
}
