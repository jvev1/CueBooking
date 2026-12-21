import { beforeEach, describe, expect, it, vi } from 'vitest';

import { registrarPush } from '@/sw-push.js';

let manejadores;
let scope;

function lanzar(tipo, evento) {
  const esperas = [];
  evento.waitUntil = (promesa) => esperas.push(promesa);
  manejadores[tipo](evento);
  return Promise.all(esperas);
}

describe('service worker: notificaciones push', () => {
  beforeEach(() => {
    manejadores = {};
    scope = {
      addEventListener: (tipo, manejador) => {
        manejadores[tipo] = manejador;
      },
      registration: { showNotification: vi.fn().mockResolvedValue() },
      location: { origin: 'https://app.example' },
      clients: { matchAll: vi.fn(), openWindow: vi.fn().mockResolvedValue({}) },
    };
    registrarPush(scope);
  });

  describe('push', () => {
    it('muestra la notificación con el título, el texto, el icono y la url', async () => {
      const aviso = { titulo: 'Nueva propuesta', cuerpo: 'DJ Prueba ha enviado una propuesta a Noche', url: '/eventos/1' };

      await lanzar('push', { data: { json: () => aviso } });

      expect(scope.registration.showNotification).toHaveBeenCalledWith('Nueva propuesta', {
        body: 'DJ Prueba ha enviado una propuesta a Noche',
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        data: { url: '/eventos/1' },
      });
    });

    it('sin datos muestra una notificación genérica', async () => {
      await lanzar('push', { data: null });

      expect(scope.registration.showNotification).toHaveBeenCalledWith(
        'CueBooking',
        expect.objectContaining({ body: 'Tienes novedades en CueBooking', data: { url: '/' } }),
      );
    });

    it('con un JSON incorrecto no lanza error y muestra la genérica', async () => {
      const datos = {
        json: () => {
          throw new SyntaxError('JSON incorrecto');
        },
      };

      await expect(lanzar('push', { data: datos })).resolves.toBeDefined();
      expect(scope.registration.showNotification).toHaveBeenCalledWith('CueBooking', expect.any(Object));
    });
  });

  describe('notificationclick', () => {
    const notificacion = () => ({ close: vi.fn(), data: { url: '/eventos/1' } });

    it('con la app abierta cierra la notificación y enfoca la ventana existente en la url', async () => {
      const ventana = { url: 'https://app.example/propuestas', navigate: vi.fn(), focus: vi.fn().mockResolvedValue() };
      ventana.navigate.mockResolvedValue(ventana);
      scope.clients.matchAll.mockResolvedValue([ventana]);
      const aviso = notificacion();

      await lanzar('notificationclick', { notification: aviso });

      expect(aviso.close).toHaveBeenCalled();
      expect(ventana.navigate).toHaveBeenCalledWith('https://app.example/eventos/1');
      expect(ventana.focus).toHaveBeenCalled();
      expect(scope.clients.openWindow).not.toHaveBeenCalled();
    });

    it('con la app cerrada abre una ventana nueva en la url', async () => {
      scope.clients.matchAll.mockResolvedValue([]);

      await lanzar('notificationclick', { notification: notificacion() });

      expect(scope.clients.openWindow).toHaveBeenCalledWith('https://app.example/eventos/1');
    });

    it('ignora las ventanas de otros orígenes', async () => {
      scope.clients.matchAll.mockResolvedValue([{ url: 'https://otra.example/', navigate: vi.fn(), focus: vi.fn() }]);

      await lanzar('notificationclick', { notification: notificacion() });

      expect(scope.clients.openWindow).toHaveBeenCalled();
    });
  });
});
