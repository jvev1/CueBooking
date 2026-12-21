import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useCerrarSesion } from '@/composables/useCerrarSesion.js';
import { quitarSuscripcion } from '@/composables/usePush.js';
import { useSesionStore } from '@/stores/sesion.js';
import { mostrarError } from '@/utils/avisos.js';

const navigate = vi.fn();
vi.mock('@ionic/vue', () => ({ useIonRouter: () => ({ navigate }) }));
vi.mock('@/composables/usePush.js', () => ({ quitarSuscripcion: vi.fn() }));
vi.mock('@/utils/avisos.js', () => ({ mostrarError: vi.fn() }));

describe('useCerrarSesion', () => {
  let sesion;
  let orden;

  beforeEach(() => {
    vi.resetAllMocks();
    setActivePinia(createPinia());
    sesion = useSesionStore();
    orden = [];
    quitarSuscripcion.mockImplementation(async () => orden.push('suscripcion'));
    sesion.logout = vi.fn(async () => orden.push('logout'));
  });

  it('borra la suscripción push antes de cerrar la sesión y va al login', async () => {
    await useCerrarSesion()();

    expect(orden).toEqual(['suscripcion', 'logout']);
    expect(navigate).toHaveBeenCalledWith('/login', 'root', 'replace');
  });

  it('cierra la sesión aunque falle el borrado de la suscripción (que no lanza errores)', async () => {
    quitarSuscripcion.mockResolvedValue(undefined);

    await useCerrarSesion()();

    expect(sesion.logout).toHaveBeenCalled();
  });

  it('si falla el cierre de sesión avisa y no navega', async () => {
    sesion.logout.mockRejectedValue(new Error('fallo'));

    await useCerrarSesion()();

    expect(mostrarError).toHaveBeenCalledWith('No se ha podido cerrar la sesión');
    expect(navigate).not.toHaveBeenCalled();
  });
});
