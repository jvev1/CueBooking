import { afterEach, describe, expect, it, vi } from 'vitest';

import { obtenerCiudad } from '@/utils/ciudad.js';

function responder(datos, ok = true, status = 200) {
  const fetchSimulado = vi.fn().mockResolvedValue({ ok, status, json: async () => datos });
  vi.stubGlobal('fetch', fetchSimulado);
  return fetchSimulado;
}

describe('obtenerCiudad', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('redondea las coordenadas a 2 decimales y pide el nombre en español', async () => {
    const fetchSimulado = responder({ city: 'Alicante' });

    await obtenerCiudad(38.34517, -0.49073);

    const url = new URL(fetchSimulado.mock.calls[0][0]);
    expect(url.searchParams.get('latitude')).toBe('38.35');
    expect(url.searchParams.get('longitude')).toBe('-0.49');
    expect(url.searchParams.get('localityLanguage')).toBe('es');
  });

  it('devuelve la ciudad', async () => {
    responder({ city: 'Alicante', locality: 'Otro' });

    expect(await obtenerCiudad(38.34, -0.49)).toBe('Alicante');
  });

  it('si la ciudad está vacía devuelve la localidad', async () => {
    responder({ city: '', locality: 'San Vicente del Raspeig' });

    expect(await obtenerCiudad(38.39, -0.52)).toBe('San Vicente del Raspeig');
  });

  it('si no hay ciudad ni localidad devuelve null', async () => {
    responder({ city: '', locality: '' });

    expect(await obtenerCiudad(0, 0)).toBeNull();
  });

  it('si falla la red lanza el error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(obtenerCiudad(38.34, -0.49)).rejects.toThrow('Failed to fetch');
  });

  it('si el servicio responde con un error HTTP lanza el error', async () => {
    responder({}, false, 500);

    await expect(obtenerCiudad(38.34, -0.49)).rejects.toThrow('500');
  });
});
