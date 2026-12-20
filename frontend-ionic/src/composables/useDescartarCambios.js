import { useIonRouter } from '@ionic/vue';
import { onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';

import { confirmar } from '@/utils/avisos.js';

/**
 * Pide confirmación antes de salir de una pantalla con cambios sin guardar. Se hace con una guarda
 * del router y no solo en el botón atrás de la cabecera, para que también valga el botón atrás del
 * sistema y el del navegador. permitirSalida() desactiva la pregunta (al guardar, por ejemplo).
 * salir() vuelve a la pantalla anterior, o va a rutaPorDefecto si se entró directamente a esta.
 */
export function useDescartarCambios(hayCambios, rutaPorDefecto) {
  const router = useRouter();
  const ionRouter = useIonRouter();
  // La ruta de esta pantalla. No se usa useRoute porque en Ionic la pantalla sigue montada
  // aunque la ruta actual sea otra.
  const rutaPropia = router.currentRoute.value.fullPath;
  let salidaPermitida = false;
  let preguntando = false;

  const quitarGuarda = router.beforeEach(async (to, from) => {
    if (from.fullPath !== rutaPropia || salidaPermitida || !hayCambios()) return true;
    if (preguntando) return false;
    preguntando = true;
    try {
      return await confirmar({
        titulo: '¿Descartar los cambios?',
        mensaje: 'Los cambios que has hecho no se han guardado.',
        cancelar: 'Seguir editando',
        aceptar: 'Descartar',
      });
    } finally {
      preguntando = false;
    }
  });
  onBeforeUnmount(quitarGuarda);

  function permitirSalida() {
    salidaPermitida = true;
  }

  function salir() {
    if (ionRouter.canGoBack()) ionRouter.back();
    else ionRouter.navigate(rutaPorDefecto, 'root', 'replace');
  }

  return { permitirSalida, salir };
}
