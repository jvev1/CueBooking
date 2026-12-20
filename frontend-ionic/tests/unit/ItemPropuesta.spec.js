import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

import ItemPropuesta from '@/components/ItemPropuesta.vue';

const propuesta = (extra = {}) => ({
  id: 'p1',
  dj_id: 'dj1',
  precio: 350,
  duracion_minutos: 90,
  descripcion: null,
  estado: 'pendiente',
  evento: { id: 'e1', titulo: 'Noche Techno', fecha: new Date(2027, 2, 1, 21, 0).toISOString(), ciudad: 'Valencia' },
  ...extra,
});

describe('ItemPropuesta', () => {
  it('muestra el evento, el precio, la duración y el estado', () => {
    const texto = mount(ItemPropuesta, { props: { propuesta: propuesta() } }).text();

    expect(texto).toContain('Noche Techno');
    expect(texto).toContain('01/03/2027 21:00 · Valencia');
    expect(texto).toContain('350,00 € · 90 min');
    expect(texto).toContain('Pendiente');
  });

  it('solo muestra la descripción si la tiene', () => {
    const sin = mount(ItemPropuesta, { props: { propuesta: propuesta() } });
    const con = mount(ItemPropuesta, { props: { propuesta: propuesta({ descripcion: 'Sesión de techno' }) } });

    expect(sin.text()).not.toContain('Sesión de techno');
    expect(sin.findAll('p')).toHaveLength(2);
    expect(con.text()).toContain('Sesión de techno');
    expect(con.findAll('p')).toHaveLength(3);
  });

  it('sin los datos del evento (propuestas del detalle) no muestra el título', () => {
    const texto = mount(ItemPropuesta, { props: { propuesta: propuesta({ evento: undefined }) } }).text();

    expect(texto).not.toContain('Noche Techno');
    expect(texto).toContain('350,00 € · 90 min');
  });

  it('muestra el nombre del DJ solo si se pasa', () => {
    const sin = mount(ItemPropuesta, { props: { propuesta: propuesta() } });
    const con = mount(ItemPropuesta, { props: { propuesta: propuesta(), nombreDj: 'DJ Prueba' } });

    expect(sin.text()).not.toContain('DJ:');
    expect(con.text()).toContain('DJ: DJ Prueba');
  });

  it('el botón de retirar solo está si es retirable y emite la propuesta', async () => {
    const sin = mount(ItemPropuesta, { props: { propuesta: propuesta() } });
    const con = mount(ItemPropuesta, { props: { propuesta: propuesta(), retirable: true } });

    expect(sin.find('ion-button').exists()).toBe(false);
    await con.find('ion-button').trigger('click');
    expect(con.emitted('retirar')[0][0].id).toBe('p1');
  });
});
