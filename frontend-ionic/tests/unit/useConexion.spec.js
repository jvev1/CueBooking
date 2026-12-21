import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent } from 'vue';

import { useConexion } from '@/composables/useConexion.js';

const Prueba = defineComponent({
  setup() {
    return useConexion();
  },
  template: '<p>{{ enLinea }}</p>',
});

const conectado = (valor) => vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(valor);

describe('useConexion', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('empieza con el valor de navigator.onLine', () => {
    conectado(false);
    expect(mount(Prueba).text()).toBe('false');

    conectado(true);
    expect(mount(Prueba).text()).toBe('true');
  });

  it('pasa a falso con offline y a verdadero con online', async () => {
    conectado(true);
    const wrapper = mount(Prueba);

    window.dispatchEvent(new Event('offline'));
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toBe('false');

    window.dispatchEvent(new Event('online'));
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toBe('true');
  });

  it('quita los listeners al desmontar', () => {
    const quitar = vi.spyOn(window, 'removeEventListener');
    const wrapper = mount(Prueba);

    wrapper.unmount();

    const quitados = quitar.mock.calls.map(([evento]) => evento);
    expect(quitados).toContain('online');
    expect(quitados).toContain('offline');
  });
});
