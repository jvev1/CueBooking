import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cargarSesionConLimite, TIEMPO_MAXIMO_SESION } from '@/utils/cargarSesion.js';

describe('cargarSesionConLimite', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('si la sesión se recupera a tiempo, termina sin error y sin esperar al límite', async () => {
    const sesion = { cargarSesion: vi.fn().mockResolvedValue() };

    await expect(cargarSesionConLimite(sesion)).resolves.toBeUndefined();

    expect(vi.getTimerCount()).toBe(0);
  });

  it('si cargarSesion falla antes del límite, relanza su error', async () => {
    const sesion = { cargarSesion: vi.fn().mockRejectedValue(new Error('Perfil no encontrado')) };

    await expect(cargarSesionConLimite(sesion)).rejects.toThrow('Perfil no encontrado');
  });

  it('si no responde en 8 segundos, lanza el error de conexión', async () => {
    const sesion = { cargarSesion: vi.fn(() => new Promise(() => {})) };
    const resultado = cargarSesionConLimite(sesion);
    const comprobacion = expect(resultado).rejects.toThrow('No se ha podido conectar con el servidor');

    await vi.advanceTimersByTimeAsync(TIEMPO_MAXIMO_SESION);

    await comprobacion;
  });

  it('antes de los 8 segundos sigue esperando', async () => {
    const sesion = { cargarSesion: vi.fn(() => new Promise(() => {})) };
    let terminado = false;
    cargarSesionConLimite(sesion).catch(() => {}).finally(() => (terminado = true));

    await vi.advanceTimersByTimeAsync(TIEMPO_MAXIMO_SESION - 1);

    expect(terminado).toBe(false);
  });
});
