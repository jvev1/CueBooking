import { describe, expect, it } from 'vitest';
import { nextTick } from 'vue';

import { useFormularioPropuesta } from '@/composables/useFormularioPropuesta.js';

function rellenar(formulario, extra = {}) {
  Object.assign(formulario.campos, { eventoId: 'e1', precio: '300', duracion: '120', ...extra });
}

describe('Formulario de propuesta', () => {
  it('con todo vacío da errores en evento, precio y duración y no devuelve datos', () => {
    const formulario = useFormularioPropuesta();

    expect(formulario.enviar()).toBeNull();
    expect(Object.keys(formulario.errores.value).sort()).toEqual(['duracion_minutos', 'eventoId', 'precio']);
    expect(formulario.errores.value.eventoId).toBe('Elige un evento');
  });

  it('un precio negativo da error', () => {
    const formulario = useFormularioPropuesta();
    rellenar(formulario, { precio: '-5' });

    expect(formulario.enviar()).toBeNull();
    expect(formulario.errores.value.precio).toBe('El precio no puede ser negativo');
  });

  it('una duración 0, 721 o con decimales da el error de duración', () => {
    for (const duracion of ['0', '721', '90.5']) {
      const formulario = useFormularioPropuesta();
      rellenar(formulario, { duracion });

      expect(formulario.enviar()).toBeNull();
      expect(formulario.errores.value.duracion_minutos).toBe('La duración debe ser un entero entre 1 y 720 minutos');
    }
  });

  it('una descripción de más de 1000 caracteres da error', () => {
    const formulario = useFormularioPropuesta();
    rellenar(formulario, { descripcion: 'a'.repeat(1001) });

    expect(formulario.enviar()).toBeNull();
    expect(formulario.errores.value.descripcion).toBe('La descripción no puede superar 1000 caracteres');
  });

  it('con los campos correctos devuelve el evento y los datos con números y la descripción vacía a null', () => {
    const formulario = useFormularioPropuesta();
    rellenar(formulario, { precio: '250,5', descripcion: '   ' });

    expect(formulario.enviar()).toEqual({
      eventoId: 'e1',
      datos: { precio: 250.5, duracion_minutos: 120, descripcion: null },
    });
    expect(formulario.errores.value).toEqual({});
  });

  it('la descripción se envía sin espacios sobrantes', () => {
    const formulario = useFormularioPropuesta();
    rellenar(formulario, { descripcion: '  Sesión de techno  ' });

    expect(formulario.enviar().datos.descripcion).toBe('Sesión de techno');
  });

  it('el error de un campo desaparece en cuanto el valor es válido', async () => {
    const formulario = useFormularioPropuesta();
    formulario.enviar();
    expect(formulario.errores.value.precio).toBeDefined();

    formulario.campos.precio = '100';
    await nextTick();

    expect(formulario.errores.value.precio).toBeUndefined();
    expect(formulario.errores.value.duracion_minutos).toBeDefined();
  });

  it('hayCambios es falso al abrir, verdadero al escribir algo y falso si se deja vacío otra vez', () => {
    const formulario = useFormularioPropuesta();
    expect(formulario.hayCambios.value).toBe(false);

    formulario.campos.descripcion = 'Hola';
    expect(formulario.hayCambios.value).toBe(true);

    formulario.campos.descripcion = '  ';
    expect(formulario.hayCambios.value).toBe(false);

    formulario.campos.eventoId = 'e1';
    expect(formulario.hayCambios.value).toBe(true);
  });
});
