import { useIonRouter } from '@ionic/vue';

import { quitarSuscripcion } from '@/composables/usePush.js';
import { usePropuestasStore } from '@/stores/propuestas.js';
import { useSesionStore } from '@/stores/sesion.js';
import { mostrarError } from '@/utils/avisos.js';

/** Cierre de sesión de las pantallas con cabecera (listado de eventos y de propuestas). */
export function useCerrarSesion() {
  const sesion = useSesionStore();
  const propuestas = usePropuestasStore();
  const router = useIonRouter();

  return async function cerrarSesion() {
    // Con la sesión todavía iniciada (la necesita la base de datos). Nunca lanza un error
    await quitarSuscripcion();
    try {
      await sesion.logout();
    } catch {
      // Si falla el cierre, la sesión se mantiene y se sigue en la pantalla.
      // Se usa un mensaje fijo porque el del navegador ("Failed to fetch") está en inglés.
      mostrarError('No se ha podido cerrar la sesión');
      return;
    }
    // Las propuestas son del usuario que cierra sesión: no deben verse con el siguiente
    propuestas.$reset();
    // Se reemplaza la pila: el botón atrás no vuelve a la pantalla anterior
    router.navigate('/login', 'root', 'replace');
  };
}
