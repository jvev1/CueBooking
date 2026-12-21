import { Capacitor } from '@capacitor/core';
import { borrarSuscripcion, existeSuscripcion, guardarSuscripcion } from '@backend/services/suscripciones.js';
import { ref } from 'vue';

import { mostrarError } from '@/utils/avisos.js';

export const MENSAJE_BLOQUEADO = 'Has bloqueado las notificaciones. Actívalas en los ajustes del navegador';
export const MENSAJE_SIN_CONEXION = 'Sin conexión. No se pueden cambiar los avisos';
const ERROR_ACTIVAR = 'No se han podido activar los avisos';
const ERROR_DESACTIVAR = 'No se han podido desactivar los avisos';
// Tiempo máximo para que el service worker esté listo y, al cerrar sesión, para borrar la suscripción
const ESPERA_MS = 5000;

/** Push solo en la PWA: hace falta service worker, Push API y notificaciones, y la app nativa no lo usa. */
export function pushSoportado() {
  return (
    !Capacitor.isNativePlatform() &&
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    typeof window !== 'undefined' &&
    'PushManager' in window &&
    'Notification' in window
  );
}

function conLimite(promesa, mensaje) {
  return Promise.race([
    promesa,
    new Promise((_, rechazar) => setTimeout(() => rechazar(new Error(mensaje)), ESPERA_MS)),
  ]);
}

function registroDelServiceWorker() {
  return conLimite(navigator.serviceWorker.ready, 'El service worker no está listo');
}

// La clave pública VAPID viene en base64 url-safe y la Push API la quiere como bytes
function claveEnBytes(base64) {
  const relleno = '='.repeat((4 - (base64.length % 4)) % 4);
  const binario = atob((base64 + relleno).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binario, (caracter) => caracter.charCodeAt(0));
}

/**
 * Borra la suscripción push de este dispositivo (base de datos y navegador).
 * Se usa al cerrar sesión: no lanza nunca un error y no espera más de unos segundos.
 */
export async function quitarSuscripcion() {
  if (!pushSoportado()) return;
  try {
    const registro = await registroDelServiceWorker();
    const suscripcion = await registro.pushManager.getSubscription();
    if (!suscripcion) return;
    try {
      await conLimite(borrarSuscripcion(suscripcion.endpoint), 'Tiempo agotado');
    } catch {
      // Sin conexión o error: se anula igualmente en el navegador. La Edge Function borra las caducadas
    }
    await suscripcion.unsubscribe();
  } catch {
    // Nunca debe impedir cerrar la sesión
  }
}

/** Estado y acciones del interruptor "Avisos de nuevas propuestas" de este dispositivo. */
export function usePush() {
  const soportado = pushSoportado();
  const activo = ref(false);
  const bloqueado = ref(false);
  const cambiando = ref(false);

  async function comprobar() {
    if (!soportado) return;
    bloqueado.value = Notification.permission === 'denied';
    activo.value = false;
    if (Notification.permission !== 'granted') return;
    try {
      const registro = await registroDelServiceWorker();
      const suscripcion = await registro.pushManager.getSubscription();
      activo.value = suscripcion ? await existeSuscripcion(suscripcion.endpoint) : false;
    } catch {
      activo.value = false;
    }
  }

  async function activar() {
    if (cambiando.value) return false;
    if (!navigator.onLine) {
      mostrarError(MENSAJE_SIN_CONEXION);
      return false;
    }
    cambiando.value = true;
    try {
      if (Notification.permission === 'denied') {
        bloqueado.value = true;
        mostrarError(MENSAJE_BLOQUEADO);
        return false;
      }
      // El permiso se pide aquí, al activar el interruptor, y no al abrir la app
      const permiso = await Notification.requestPermission();
      if (permiso !== 'granted') {
        if (permiso === 'denied') {
          bloqueado.value = true;
          mostrarError(MENSAJE_BLOQUEADO);
        }
        return false;
      }

      const registro = await registroDelServiceWorker();
      const suscripcion =
        (await registro.pushManager.getSubscription()) ??
        (await registro.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: claveEnBytes(import.meta.env.VITE_VAPID_PUBLIC_KEY),
        }));
      try {
        await guardarSuscripcion(suscripcion.toJSON());
      } catch (error) {
        // Sin la suscripción guardada no habría avisos: se deja el navegador como estaba
        await suscripcion.unsubscribe().catch(() => {});
        throw error;
      }
      activo.value = true;
      return true;
    } catch {
      mostrarError(ERROR_ACTIVAR);
      return false;
    } finally {
      cambiando.value = false;
    }
  }

  async function desactivar() {
    if (cambiando.value) return false;
    if (!navigator.onLine) {
      mostrarError(MENSAJE_SIN_CONEXION);
      return false;
    }
    cambiando.value = true;
    try {
      const registro = await registroDelServiceWorker();
      const suscripcion = await registro.pushManager.getSubscription();
      if (suscripcion) {
        await borrarSuscripcion(suscripcion.endpoint);
        await suscripcion.unsubscribe();
      }
      activo.value = false;
      return true;
    } catch {
      mostrarError(ERROR_DESACTIVAR);
      return false;
    } finally {
      cambiando.value = false;
    }
  }

  return { soportado, activo, bloqueado, cambiando, comprobar, activar, desactivar, quitarSuscripcion };
}
