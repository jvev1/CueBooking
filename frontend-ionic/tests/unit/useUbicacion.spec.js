import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useUbicacion } from '@/composables/useUbicacion.js';
import { mostrarError } from '@/utils/avisos.js';
import { obtenerCiudad } from '@/utils/ciudad.js';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: vi.fn() } }));
vi.mock('@capacitor/geolocation', () => ({
  Geolocation: {
    checkPermissions: vi.fn(),
    requestPermissions: vi.fn(),
    getCurrentPosition: vi.fn(),
  },
}));
vi.mock('@/utils/avisos.js', () => ({ mostrarError: vi.fn() }));
vi.mock('@/utils/ciudad.js', () => ({ obtenerCiudad: vi.fn() }));

const MENSAJE_PERMISO = 'No has dado permiso para usar la ubicación. Escribe la ciudad a mano';
const POSICION = { coords: { latitude: 38.34, longitude: -0.49 } };
const concedidos = { location: 'granted', coarseLocation: 'granted' };

function errorDePosicion(code) {
  return Object.assign(new Error('error de posición'), { code });
}

describe('useUbicacion en el navegador', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    Capacitor.isNativePlatform.mockReturnValue(false);
    Geolocation.getCurrentPosition.mockResolvedValue(POSICION);
    obtenerCiudad.mockResolvedValue('Alicante');
  });

  it('devuelve la ciudad y no avisa de ningún error', async () => {
    const { usarMiUbicacion } = useUbicacion();

    expect(await usarMiUbicacion()).toBe('Alicante');
    expect(obtenerCiudad).toHaveBeenCalledWith(38.34, -0.49);
    expect(mostrarError).not.toHaveBeenCalled();
  });

  it('pide primero la posición aproximada, con 4 segundos', async () => {
    await useUbicacion().usarMiUbicacion();

    expect(Geolocation.getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(Geolocation.getCurrentPosition).toHaveBeenCalledWith({ enableHighAccuracy: false, timeout: 4000 });
  });

  it('si la aproximada no responde, prueba con el GPS y 6 segundos más', async () => {
    Geolocation.getCurrentPosition.mockRejectedValueOnce(errorDePosicion(3));

    expect(await useUbicacion().usarMiUbicacion()).toBe('Alicante');
    expect(Geolocation.getCurrentPosition).toHaveBeenNthCalledWith(2, { enableHighAccuracy: true, timeout: 6000 });
    expect(mostrarError).not.toHaveBeenCalled();
  });

  it('si el permiso está denegado no prueba con el GPS', async () => {
    Geolocation.getCurrentPosition.mockRejectedValue(errorDePosicion(1));

    await useUbicacion().usarMiUbicacion();

    expect(Geolocation.getCurrentPosition).toHaveBeenCalledTimes(1);
  });

  it('no comprueba ni pide los permisos a mano', async () => {
    await useUbicacion().usarMiUbicacion();

    expect(Geolocation.checkPermissions).not.toHaveBeenCalled();
    expect(Geolocation.requestPermissions).not.toHaveBeenCalled();
  });

  it('permiso denegado (código 1): avisa y devuelve null', async () => {
    Geolocation.getCurrentPosition.mockRejectedValue(errorDePosicion(1));

    expect(await useUbicacion().usarMiUbicacion()).toBeNull();
    expect(mostrarError).toHaveBeenCalledWith(MENSAJE_PERMISO);
    expect(obtenerCiudad).not.toHaveBeenCalled();
  });

  it.each([
    ['posición no disponible', 2],
    ['tiempo agotado', 3],
  ])('%s (código %i): avisa y devuelve null', async (_nombre, codigo) => {
    Geolocation.getCurrentPosition.mockRejectedValue(errorDePosicion(codigo));

    expect(await useUbicacion().usarMiUbicacion()).toBeNull();
    expect(mostrarError).toHaveBeenCalledWith('No se ha podido obtener tu ubicación');
  });

  it('si falla la consulta de la ciudad avisa y devuelve null', async () => {
    obtenerCiudad.mockRejectedValue(new TypeError('Failed to fetch'));

    expect(await useUbicacion().usarMiUbicacion()).toBeNull();
    expect(mostrarError).toHaveBeenCalledWith('No se ha podido obtener la ciudad');
  });

  it('si el servicio no devuelve ciudad avisa y devuelve null', async () => {
    obtenerCiudad.mockResolvedValue(null);

    expect(await useUbicacion().usarMiUbicacion()).toBeNull();
    expect(mostrarError).toHaveBeenCalledWith('No se ha podido determinar la ciudad');
  });

  it('buscando es verdadero mientras busca y falso al terminar, con éxito o con error', async () => {
    let resolver;
    Geolocation.getCurrentPosition.mockReturnValue(new Promise((resolve) => (resolver = resolve)));
    const { buscando, usarMiUbicacion } = useUbicacion();

    const busqueda = usarMiUbicacion();
    expect(buscando.value).toBe(true);
    resolver(POSICION);
    await busqueda;
    expect(buscando.value).toBe(false);

    Geolocation.getCurrentPosition.mockRejectedValue(errorDePosicion(2));
    await usarMiUbicacion();
    expect(buscando.value).toBe(false);
  });

  it('una segunda pulsación mientras busca no hace nada', async () => {
    let resolver;
    Geolocation.getCurrentPosition.mockReturnValue(new Promise((resolve) => (resolver = resolve)));
    const { usarMiUbicacion } = useUbicacion();

    const primera = usarMiUbicacion();
    const segunda = await usarMiUbicacion();
    resolver(POSICION);
    await primera;

    expect(segunda).toBeNull();
    expect(Geolocation.getCurrentPosition).toHaveBeenCalledTimes(1);
  });
});

describe('useUbicacion en la app nativa', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    Capacitor.isNativePlatform.mockReturnValue(true);
    Geolocation.getCurrentPosition.mockResolvedValue(POSICION);
    obtenerCiudad.mockResolvedValue('Alicante');
  });

  it('con el permiso ya concedido no lo pide y devuelve la ciudad', async () => {
    Geolocation.checkPermissions.mockResolvedValue(concedidos);

    expect(await useUbicacion().usarMiUbicacion()).toBe('Alicante');
    expect(Geolocation.requestPermissions).not.toHaveBeenCalled();
  });

  it('con el permiso en "prompt" lo pide y, si se concede, devuelve la ciudad', async () => {
    Geolocation.checkPermissions.mockResolvedValue({ location: 'prompt', coarseLocation: 'prompt' });
    Geolocation.requestPermissions.mockResolvedValue(concedidos);

    expect(await useUbicacion().usarMiUbicacion()).toBe('Alicante');
    expect(Geolocation.requestPermissions).toHaveBeenCalledWith({ permissions: ['location'] });
  });

  it('con el permiso en "prompt" que se deniega avisa, no pide la posición y devuelve null', async () => {
    Geolocation.checkPermissions.mockResolvedValue({ location: 'prompt', coarseLocation: 'prompt' });
    Geolocation.requestPermissions.mockResolvedValue({ location: 'denied', coarseLocation: 'denied' });

    expect(await useUbicacion().usarMiUbicacion()).toBeNull();
    expect(mostrarError).toHaveBeenCalledWith(MENSAJE_PERMISO);
    expect(Geolocation.getCurrentPosition).not.toHaveBeenCalled();
  });

  it('con el permiso denegado avisa sin volver a pedirlo', async () => {
    Geolocation.checkPermissions.mockResolvedValue({ location: 'denied', coarseLocation: 'denied' });

    expect(await useUbicacion().usarMiUbicacion()).toBeNull();
    expect(mostrarError).toHaveBeenCalledWith(MENSAJE_PERMISO);
    expect(Geolocation.requestPermissions).not.toHaveBeenCalled();
    expect(Geolocation.getCurrentPosition).not.toHaveBeenCalled();
  });

  it('con solo la ubicación aproximada concedida sigue adelante', async () => {
    Geolocation.checkPermissions.mockResolvedValue({ location: 'denied', coarseLocation: 'granted' });

    expect(await useUbicacion().usarMiUbicacion()).toBe('Alicante');
  });
});
