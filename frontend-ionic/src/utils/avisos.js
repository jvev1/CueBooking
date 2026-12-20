import { alertController, toastController } from '@ionic/vue';

async function mostrarToast(mensaje, color) {
  const toast = await toastController.create({ message: mensaje, duration: 3500, position: 'bottom', color });
  await toast.present();
}

/** Toast de error en la parte de abajo, con la misma duración y posición en toda la app. */
export function mostrarError(mensaje) {
  return mostrarToast(mensaje, 'danger');
}

/** Toast de confirmación de que una acción ha ido bien ("Evento creado"). */
export function mostrarExito(mensaje) {
  return mostrarToast(mensaje, 'success');
}

/**
 * Alert con dos botones. Devuelve true si se pulsa el de aceptar y false si se pulsa el de
 * cancelar o se cierra de otra forma. El mensaje se muestra como texto, no como HTML.
 */
export async function confirmar({ titulo, mensaje, cancelar, aceptar }) {
  const alerta = await alertController.create({
    header: titulo,
    message: mensaje,
    buttons: [
      { text: cancelar, role: 'cancel' },
      { text: aceptar, role: 'confirm' },
    ],
  });
  await alerta.present();
  const { role } = await alerta.onDidDismiss();
  return role === 'confirm';
}
