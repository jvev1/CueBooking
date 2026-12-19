import { toastController } from '@ionic/vue';

/** Toast de error en la parte de abajo, con la misma duración y posición en toda la app. */
export async function mostrarError(mensaje) {
  const toast = await toastController.create({
    message: mensaje,
    duration: 3500,
    position: 'bottom',
    color: 'danger',
  });
  await toast.present();
}
