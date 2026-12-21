import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  MENSAJE_BLOQUEADO,
  MENSAJE_SIN_CONEXION,
  pushSoportado,
  quitarSuscripcion,
  usePush,
} from '@/composables/usePush.js';
import { mostrarError } from '@/utils/avisos.js';
import { borrarSuscripcion, existeSuscripcion, guardarSuscripcion } from '@backend/services/suscripciones.js';
import { Capacitor } from '@capacitor/core';

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: vi.fn() } }));
vi.mock('@/utils/avisos.js', () => ({ mostrarError: vi.fn() }));
vi.mock('@backend/services/suscripciones.js', () => ({
  guardarSuscripcion: vi.fn(),
  borrarSuscripcion: vi.fn(),
  existeSuscripcion: vi.fn(),
}));

let suscripcion;
let pushManager;

function prepararNavegador({ permiso = 'default', pedir = 'granted', enLinea = true } = {}) {
  suscripcion = {
    endpoint: 'https://push.example/abc',
    toJSON: () => ({ endpoint: 'https://push.example/abc', keys: { p256dh: 'p', auth: 'a' } }),
    unsubscribe: vi.fn().mockResolvedValue(true),
  };
  pushManager = {
    getSubscription: vi.fn().mockResolvedValue(null),
    subscribe: vi.fn().mockResolvedValue(suscripcion),
  };
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { ready: Promise.resolve({ pushManager }) },
  });
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: enLinea });
  window.PushManager = class {};
  window.Notification = { permission: permiso, requestPermission: vi.fn().mockResolvedValue(pedir) };
}

describe('usePush', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv('VITE_VAPID_PUBLIC_KEY', 'AQID');
    Capacitor.isNativePlatform.mockReturnValue(false);
    guardarSuscripcion.mockResolvedValue();
    borrarSuscripcion.mockResolvedValue();
    prepararNavegador();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    delete window.PushManager;
    delete window.Notification;
    delete navigator.serviceWorker;
  });

  describe('soporte', () => {
    it('sin Push API no está soportado', () => {
      delete window.PushManager;
      expect(pushSoportado()).toBe(false);
      expect(usePush().soportado).toBe(false);
    });

    it('en la app nativa de Capacitor no está soportado', () => {
      Capacitor.isNativePlatform.mockReturnValue(true);
      expect(usePush().soportado).toBe(false);
    });

    it('en un navegador con Push API sí', () => {
      expect(usePush().soportado).toBe(true);
    });
  });

  describe('activar', () => {
    it('con el permiso concedido suscribe con la clave pública, guarda la suscripción y queda activo', async () => {
      const push = usePush();

      expect(await push.activar()).toBe(true);

      expect(window.Notification.requestPermission).toHaveBeenCalledTimes(1);
      expect(pushManager.subscribe).toHaveBeenCalledWith({
        userVisibleOnly: true,
        applicationServerKey: new Uint8Array([1, 2, 3]),
      });
      expect(guardarSuscripcion).toHaveBeenCalledWith({
        endpoint: 'https://push.example/abc',
        keys: { p256dh: 'p', auth: 'a' },
      });
      expect(push.activo.value).toBe(true);
      expect(mostrarError).not.toHaveBeenCalled();
    });

    it('si el navegador ya tenía una suscripción, la reutiliza', async () => {
      pushManager.getSubscription.mockResolvedValue(suscripcion);

      await usePush().activar();

      expect(pushManager.subscribe).not.toHaveBeenCalled();
      expect(guardarSuscripcion).toHaveBeenCalled();
    });

    it('si se deniega el permiso no guarda nada, queda bloqueado y avisa', async () => {
      prepararNavegador({ pedir: 'denied' });
      const push = usePush();

      expect(await push.activar()).toBe(false);

      expect(push.bloqueado.value).toBe(true);
      expect(push.activo.value).toBe(false);
      expect(mostrarError).toHaveBeenCalledWith(MENSAJE_BLOQUEADO);
      expect(pushManager.subscribe).not.toHaveBeenCalled();
      expect(guardarSuscripcion).not.toHaveBeenCalled();
    });

    it('si el permiso ya estaba bloqueado no lo vuelve a pedir y avisa', async () => {
      prepararNavegador({ permiso: 'denied' });
      const push = usePush();

      await push.activar();

      expect(window.Notification.requestPermission).not.toHaveBeenCalled();
      expect(push.bloqueado.value).toBe(true);
      expect(mostrarError).toHaveBeenCalledWith(MENSAJE_BLOQUEADO);
      expect(guardarSuscripcion).not.toHaveBeenCalled();
    });

    it('si se cierra el cuadro de permiso sin elegir, no avisa de bloqueo ni guarda nada', async () => {
      prepararNavegador({ pedir: 'default' });
      const push = usePush();

      expect(await push.activar()).toBe(false);

      expect(push.bloqueado.value).toBe(false);
      expect(mostrarError).not.toHaveBeenCalled();
      expect(guardarSuscripcion).not.toHaveBeenCalled();
    });

    it('sin conexión avisa y no cambia nada', async () => {
      prepararNavegador({ enLinea: false });
      const push = usePush();

      expect(await push.activar()).toBe(false);

      expect(mostrarError).toHaveBeenCalledWith(MENSAJE_SIN_CONEXION);
      expect(window.Notification.requestPermission).not.toHaveBeenCalled();
      expect(push.activo.value).toBe(false);
    });

    it('si falla guardar la suscripción la anula en el navegador, no queda activo y avisa', async () => {
      guardarSuscripcion.mockRejectedValue(new Error('fallo'));
      const push = usePush();

      expect(await push.activar()).toBe(false);

      expect(suscripcion.unsubscribe).toHaveBeenCalled();
      expect(push.activo.value).toBe(false);
      expect(mostrarError).toHaveBeenCalledWith('No se han podido activar los avisos');
    });

    it('cambiando es verdadero mientras trabaja y falso al terminar, con éxito o con error', async () => {
      const push = usePush();
      const promesa = push.activar();
      expect(push.cambiando.value).toBe(true);
      await promesa;
      expect(push.cambiando.value).toBe(false);

      guardarSuscripcion.mockRejectedValue(new Error('fallo'));
      await push.activar();
      expect(push.cambiando.value).toBe(false);
    });
  });

  describe('desactivar', () => {
    it('borra la suscripción de la base de datos y del navegador y queda inactivo', async () => {
      pushManager.getSubscription.mockResolvedValue(suscripcion);
      const push = usePush();
      push.activo.value = true;

      expect(await push.desactivar()).toBe(true);

      expect(borrarSuscripcion).toHaveBeenCalledWith('https://push.example/abc');
      expect(suscripcion.unsubscribe).toHaveBeenCalled();
      expect(push.activo.value).toBe(false);
    });

    it('si falla el borrado sigue activo y avisa', async () => {
      pushManager.getSubscription.mockResolvedValue(suscripcion);
      borrarSuscripcion.mockRejectedValue(new Error('fallo'));
      const push = usePush();
      push.activo.value = true;

      expect(await push.desactivar()).toBe(false);

      expect(push.activo.value).toBe(true);
      expect(mostrarError).toHaveBeenCalledWith('No se han podido desactivar los avisos');
    });

    it('sin conexión avisa y no cambia nada', async () => {
      prepararNavegador({ enLinea: false });
      const push = usePush();
      push.activo.value = true;

      await push.desactivar();

      expect(mostrarError).toHaveBeenCalledWith(MENSAJE_SIN_CONEXION);
      expect(borrarSuscripcion).not.toHaveBeenCalled();
      expect(push.activo.value).toBe(true);
    });
  });

  describe('comprobar', () => {
    it('está activo con el permiso concedido y la suscripción guardada', async () => {
      prepararNavegador({ permiso: 'granted' });
      pushManager.getSubscription.mockResolvedValue(suscripcion);
      existeSuscripcion.mockResolvedValue(true);
      const push = usePush();

      await push.comprobar();

      expect(push.activo.value).toBe(true);
      expect(push.bloqueado.value).toBe(false);
    });

    it('no está activo si la suscripción no está guardada para este usuario', async () => {
      prepararNavegador({ permiso: 'granted' });
      pushManager.getSubscription.mockResolvedValue(suscripcion);
      existeSuscripcion.mockResolvedValue(false);
      const push = usePush();

      await push.comprobar();

      expect(push.activo.value).toBe(false);
    });

    it('no está activo si el permiso no está concedido, y con "denied" queda bloqueado', async () => {
      prepararNavegador({ permiso: 'denied' });
      const push = usePush();

      await push.comprobar();

      expect(push.activo.value).toBe(false);
      expect(push.bloqueado.value).toBe(true);
      expect(existeSuscripcion).not.toHaveBeenCalled();
    });

    it('si falla la consulta no queda activo ni lanza el error', async () => {
      prepararNavegador({ permiso: 'granted' });
      pushManager.getSubscription.mockResolvedValue(suscripcion);
      existeSuscripcion.mockRejectedValue(new Error('sin conexión'));
      const push = usePush();

      await expect(push.comprobar()).resolves.toBeUndefined();
      expect(push.activo.value).toBe(false);
    });
  });

  describe('quitarSuscripcion', () => {
    it('borra la suscripción y la anula en el navegador', async () => {
      pushManager.getSubscription.mockResolvedValue(suscripcion);

      await quitarSuscripcion();

      expect(borrarSuscripcion).toHaveBeenCalledWith('https://push.example/abc');
      expect(suscripcion.unsubscribe).toHaveBeenCalled();
    });

    it('si falla el borrado de la base de datos, la anula igualmente en el navegador', async () => {
      pushManager.getSubscription.mockResolvedValue(suscripcion);
      borrarSuscripcion.mockRejectedValue(new Error('sin conexión'));

      await expect(quitarSuscripcion()).resolves.toBeUndefined();
      expect(suscripcion.unsubscribe).toHaveBeenCalled();
    });

    it('no lanza nunca un error, ni siquiera si falla el service worker', async () => {
      Object.defineProperty(navigator, 'serviceWorker', {
        configurable: true,
        value: { ready: Promise.reject(new Error('sin service worker')) },
      });

      await expect(quitarSuscripcion()).resolves.toBeUndefined();
    });

    it('sin suscripción o sin soporte no hace nada', async () => {
      await quitarSuscripcion();
      expect(borrarSuscripcion).not.toHaveBeenCalled();

      delete window.PushManager;
      await quitarSuscripcion();
      expect(borrarSuscripcion).not.toHaveBeenCalled();
    });
  });
});
