import { IonToggle } from '@ionic/vue';
import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

import AvisosPush from '@/components/AvisosPush.vue';
import { MENSAJE_BLOQUEADO, usePush } from '@/composables/usePush.js';

vi.mock('@/composables/usePush.js', () => ({
  usePush: vi.fn(),
  MENSAJE_BLOQUEADO: 'Has bloqueado las notificaciones. Actívalas en los ajustes del navegador',
}));

let estado;

function montar() {
  return mount(AvisosPush);
}

describe('AvisosPush (interruptor de avisos)', () => {
  beforeEach(() => {
    estado = {
      soportado: true,
      activo: ref(false),
      bloqueado: ref(false),
      cambiando: ref(false),
      comprobar: vi.fn(),
      activar: vi.fn().mockResolvedValue(true),
      desactivar: vi.fn().mockResolvedValue(true),
    };
    usePush.mockReturnValue(estado);
  });

  it('con soporte muestra el interruptor con su explicación y comprueba el estado al montarse', () => {
    const wrapper = montar();

    expect(wrapper.findComponent(IonToggle).exists()).toBe(true);
    expect(wrapper.text()).toContain('Avisos de nuevas propuestas');
    expect(wrapper.text()).toContain('cuando un DJ envíe una propuesta');
    expect(estado.comprobar).toHaveBeenCalledTimes(1);
  });

  it('sin soporte no muestra nada, ni error', () => {
    estado.soportado = false;
    const wrapper = montar();

    expect(wrapper.findComponent(IonToggle).exists()).toBe(false);
    expect(wrapper.text()).toBe('');
  });

  it('refleja el estado: activo marca el interruptor', async () => {
    estado.activo.value = true;
    const wrapper = montar();

    expect(wrapper.findComponent(IonToggle).props('checked')).toBe(true);
  });

  it('está desactivado mientras cambia', () => {
    estado.cambiando.value = true;

    expect(montar().findComponent(IonToggle).props('disabled')).toBe(true);
  });

  it('bloqueado: interruptor desactivado y muestra el aviso', () => {
    estado.bloqueado.value = true;
    const wrapper = montar();

    expect(wrapper.findComponent(IonToggle).props('disabled')).toBe(true);
    expect(wrapper.text()).toContain(MENSAJE_BLOQUEADO);
  });

  it('al encenderlo llama a activar, y al apagarlo a desactivar', async () => {
    const wrapper = montar();
    const toggle = wrapper.findComponent(IonToggle);

    toggle.vm.$emit('ionChange', { detail: { checked: true }, target: {} });
    await flushPromises();
    expect(estado.activar).toHaveBeenCalledTimes(1);

    estado.activo.value = true;
    toggle.vm.$emit('ionChange', { detail: { checked: false }, target: {} });
    await flushPromises();
    expect(estado.desactivar).toHaveBeenCalledTimes(1);
  });

  it('si no se consigue cambiar, el interruptor vuelve a su estado real', async () => {
    estado.activar.mockResolvedValue(false);
    const wrapper = montar();
    const objetivo = { checked: true };

    wrapper.findComponent(IonToggle).vm.$emit('ionChange', { detail: { checked: true }, target: objetivo });
    await flushPromises();

    expect(objetivo.checked).toBe(false);
  });
});
