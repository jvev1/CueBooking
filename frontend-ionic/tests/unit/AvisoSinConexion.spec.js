import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';

import AvisoSinConexion from '@/components/AvisoSinConexion.vue';

const conectado = (valor) => vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(valor);

describe('AvisoSinConexion', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('no se muestra si hay conexión', () => {
    conectado(true);

    expect(mount(AvisoSinConexion).find('[role="status"]').exists()).toBe(false);
  });

  it('se muestra con su texto si no hay conexión', () => {
    conectado(false);

    const aviso = mount(AvisoSinConexion).find('[role="status"]');

    expect(aviso.text()).toBe('Sin conexión. Algunas acciones no estarán disponibles');
  });

  it('aparece y desaparece al cambiar la conexión', async () => {
    conectado(true);
    const wrapper = mount(AvisoSinConexion);

    conectado(false);
    window.dispatchEvent(new Event('offline'));
    await wrapper.vm.$nextTick();
    expect(wrapper.find('[role="status"]').exists()).toBe(true);

    conectado(true);
    window.dispatchEvent(new Event('online'));
    await wrapper.vm.$nextTick();
    expect(wrapper.find('[role="status"]').exists()).toBe(false);
  });
});
