import { IonButton, IonInput, IonSpinner } from '@ionic/vue';
import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

import FormularioEvento from '@/components/FormularioEvento.vue';
import { useUbicacion } from '@/composables/useUbicacion.js';

vi.mock('@/composables/useUbicacion.js', () => ({ useUbicacion: vi.fn() }));

const evento = {
  titulo: 'Noche Techno',
  descripcion: null,
  fecha: new Date(2027, 2, 1, 21, 0).toISOString(),
  ciudad: 'Madrid',
  lugar: null,
  genero: null,
  presupuesto: null,
  estado: 'abierto',
};

// El campo "Ciudad" es el único ion-input con ese texto
function campoCiudad(wrapper) {
  return wrapper.findAllComponents(IonInput).find((c) => c.props('label') === 'Ciudad *');
}

function botonUbicacion(wrapper) {
  return wrapper.findAllComponents(IonButton).find((b) => b.attributes('aria-label') === 'Usar mi ubicación');
}

describe('FormularioEvento: botón de ubicación', () => {
  let usarMiUbicacion;
  let buscando;

  beforeEach(() => {
    usarMiUbicacion = vi.fn();
    buscando = ref(false);
    useUbicacion.mockReturnValue({ buscando, usarMiUbicacion });
  });

  it('rellena la ciudad con la que devuelve la ubicación, sustituyendo lo escrito', async () => {
    usarMiUbicacion.mockResolvedValue('Alicante');
    const wrapper = mount(FormularioEvento, { props: { evento } });
    expect(campoCiudad(wrapper).props('modelValue')).toBe('Madrid');

    await botonUbicacion(wrapper).trigger('click');
    await flushPromises();

    expect(campoCiudad(wrapper).props('modelValue')).toBe('Alicante');
  });

  it('mientras busca está desactivado y muestra el indicador de carga', () => {
    buscando.value = true;
    const wrapper = mount(FormularioEvento, { props: { evento } });

    expect(botonUbicacion(wrapper).props('disabled')).toBe(true);
    expect(botonUbicacion(wrapper).findComponent(IonSpinner).exists()).toBe(true);
  });

  it('si no está buscando, está activado y no muestra el indicador', () => {
    const wrapper = mount(FormularioEvento, { props: { evento } });

    expect(botonUbicacion(wrapper).props('disabled')).toBe(false);
    expect(botonUbicacion(wrapper).findComponent(IonSpinner).exists()).toBe(false);
  });

  it('si no se obtiene ciudad deja la que estaba escrita', async () => {
    usarMiUbicacion.mockResolvedValue(null);
    const wrapper = mount(FormularioEvento, { props: { evento } });

    await botonUbicacion(wrapper).trigger('click');
    await flushPromises();

    expect(campoCiudad(wrapper).props('modelValue')).toBe('Madrid');
  });

  it('la ciudad rellenada cuenta como un cambio del formulario', async () => {
    usarMiUbicacion.mockResolvedValue('Alicante');
    const wrapper = mount(FormularioEvento, { props: { evento } });
    expect(wrapper.vm.hayCambios).toBe(false);

    await botonUbicacion(wrapper).trigger('click');
    await flushPromises();

    expect(wrapper.vm.hayCambios).toBe(true);
  });
});
