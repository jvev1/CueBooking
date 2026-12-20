import { describe, expect, it } from 'vitest';
import { nextTick } from 'vue';

import { useFormularioEvento } from '@/composables/useFormularioEvento.js';

const DIA = 24 * 60 * 60 * 1000;
const enElFuturo = (dias) => new Date(Date.now() + dias * DIA);
const enElPasado = (dias) => new Date(Date.now() - dias * DIA);

// Fecha en el formato de ion-datetime (hora local, sin segundos)
function local(fecha) {
  const dos = (n) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}T${dos(fecha.getHours())}:${dos(fecha.getMinutes())}:00`;
}

function eventoPasado() {
  return {
    id: 'e1',
    titulo: 'Noche Techno',
    descripcion: 'Una noche',
    fecha: enElPasado(10).toISOString(),
    ciudad: 'Alicante',
    lugar: 'Sala Uno',
    genero: 'techno',
    presupuesto: 500,
    estado: 'abierto',
  };
}

function rellenarObligatorios(formulario) {
  formulario.campos.titulo = 'Fiesta';
  formulario.campos.ciudad = 'Madrid';
  formulario.campos.fecha = local(enElFuturo(30));
}

describe('Formulario de evento: crear', () => {
  it('con todo vacío da errores en título, fecha y ciudad y no devuelve datos', () => {
    const formulario = useFormularioEvento();

    expect(formulario.enviar()).toBeNull();
    expect(Object.keys(formulario.errores.value).sort()).toEqual(['ciudad', 'fecha', 'titulo']);
  });

  it('título o ciudad solo con espacios dan error de campo obligatorio', () => {
    const formulario = useFormularioEvento();
    rellenarObligatorios(formulario);
    formulario.campos.titulo = '   ';
    formulario.campos.ciudad = '  ';

    expect(formulario.enviar()).toBeNull();
    expect(formulario.errores.value.titulo).toBe('El título es obligatorio');
    expect(formulario.errores.value.ciudad).toBe('La ciudad es obligatoria');
  });

  it('una fecha pasada da el error de fecha futura', () => {
    const formulario = useFormularioEvento();
    rellenarObligatorios(formulario);
    formulario.campos.fecha = local(enElPasado(1));

    expect(formulario.enviar()).toBeNull();
    expect(formulario.errores.value.fecha).toBe('La fecha del evento debe ser futura');
  });

  it('un presupuesto negativo da error', () => {
    const formulario = useFormularioEvento();
    rellenarObligatorios(formulario);
    formulario.campos.presupuesto = '-5';

    expect(formulario.enviar()).toBeNull();
    expect(formulario.errores.value.presupuesto).toBe('El presupuesto no puede ser negativo');
  });

  it('con solo los obligatorios, los opcionales van a null y los textos sin espacios sobrantes', () => {
    const formulario = useFormularioEvento();
    rellenarObligatorios(formulario);
    formulario.campos.titulo = '  Fiesta  ';

    const datos = formulario.enviar();

    expect(datos).toEqual({
      titulo: 'Fiesta',
      descripcion: null,
      fecha: new Date(formulario.campos.fecha).toISOString(),
      ciudad: 'Madrid',
      lugar: null,
      genero: null,
      presupuesto: null,
    });
    expect(formulario.errores.value).toEqual({});
  });

  it('con todos los campos, la fecha va en ISO y el presupuesto como número', () => {
    const formulario = useFormularioEvento();
    rellenarObligatorios(formulario);
    Object.assign(formulario.campos, { descripcion: ' Una fiesta ', lugar: 'Sala', genero: 'house', presupuesto: '1200,50' });

    const datos = formulario.enviar();

    expect(datos.fecha).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(datos).toMatchObject({ descripcion: 'Una fiesta', lugar: 'Sala', genero: 'house', presupuesto: 1200.5 });
    expect(datos).not.toHaveProperty('estado');
  });

  it('el error de un campo desaparece en cuanto el valor es válido', async () => {
    const formulario = useFormularioEvento();
    formulario.enviar();
    expect(formulario.errores.value.titulo).toBeDefined();

    formulario.campos.titulo = 'Fiesta';
    await nextTick();

    expect(formulario.errores.value.titulo).toBeUndefined();
    // Los demás errores siguen
    expect(formulario.errores.value.ciudad).toBeDefined();
  });

  it('hayCambios al crear es verdadero solo si se ha escrito algo', () => {
    const formulario = useFormularioEvento();
    expect(formulario.hayCambios.value).toBe(false);

    formulario.campos.lugar = 'Sala';
    expect(formulario.hayCambios.value).toBe(true);

    formulario.campos.lugar = '  ';
    expect(formulario.hayCambios.value).toBe(false);
  });
});

describe('Formulario de evento: editar', () => {
  it('empieza con los datos del evento y sin cambios', () => {
    const evento = eventoPasado();
    const formulario = useFormularioEvento(evento);

    expect(formulario.editando).toBe(true);
    expect(formulario.campos.titulo).toBe('Noche Techno');
    expect(formulario.campos.presupuesto).toBe('500');
    expect(formulario.campos.fecha).toBe(local(new Date(evento.fecha)));
    expect(formulario.hayCambios.value).toBe(false);
  });

  it('sin cambiar la fecha de un evento pasado no exige fecha futura', () => {
    const formulario = useFormularioEvento(eventoPasado());
    formulario.campos.estado = 'completado';

    expect(formulario.enviar()).toEqual({ estado: 'completado' });
    expect(formulario.errores.value).toEqual({});
  });

  it('cambiando la fecha a una pasada da el error de fecha futura', () => {
    const formulario = useFormularioEvento(eventoPasado());
    formulario.campos.fecha = local(enElPasado(2));

    expect(formulario.enviar()).toBeNull();
    expect(formulario.errores.value.fecha).toBe('La fecha del evento debe ser futura');
  });

  it('cambiando un solo campo devuelve solo ese campo', () => {
    const formulario = useFormularioEvento(eventoPasado());
    formulario.campos.ciudad = 'Valencia';

    expect(formulario.enviar()).toEqual({ ciudad: 'Valencia' });
  });

  it('sin cambiar nada devuelve un objeto vacío', () => {
    const formulario = useFormularioEvento(eventoPasado());

    expect(formulario.enviar()).toEqual({});
  });

  it('cambiando el estado devuelve el nuevo estado', () => {
    const formulario = useFormularioEvento(eventoPasado());
    formulario.campos.estado = 'cerrado';

    expect(formulario.enviar()).toEqual({ estado: 'cerrado' });
  });

  it('vaciar un campo opcional lo devuelve a null', () => {
    const formulario = useFormularioEvento(eventoPasado());
    formulario.campos.lugar = '';
    formulario.campos.genero = '';
    formulario.campos.presupuesto = '';

    expect(formulario.enviar()).toEqual({ lugar: null, genero: null, presupuesto: null });
  });

  it('un evento sin campos opcionales no cuenta como cambiado al abrirlo', () => {
    const formulario = useFormularioEvento({
      ...eventoPasado(),
      descripcion: null,
      lugar: null,
      genero: null,
      presupuesto: null,
    });

    expect(formulario.hayCambios.value).toBe(false);
    expect(formulario.enviar()).toEqual({});
  });

  it('hayCambios es falso al abrir, verdadero al cambiar y vuelve a falso si se deja como estaba', () => {
    const formulario = useFormularioEvento(eventoPasado());
    expect(formulario.hayCambios.value).toBe(false);

    formulario.campos.titulo = 'Otro título';
    expect(formulario.hayCambios.value).toBe(true);

    formulario.campos.titulo = 'Noche Techno';
    expect(formulario.hayCambios.value).toBe(false);
  });
});
