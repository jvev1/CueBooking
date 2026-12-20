import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('@backend/services/eventos.js', () => ({ buscarEventos: vi.fn() }));

import { buscarEventos } from '@backend/services/eventos.js';
import { useEventosStore } from '@/stores/eventos.js';

// Eventos con ids del desde al hasta (ambos incluidos)
const eventos = (desde, hasta) =>
  Array.from({ length: hasta - desde + 1 }, (_, i) => ({ id: `e${desde + i}`, titulo: `Evento ${desde + i}` }));

// Respuesta de buscarEventos para una página de 10 con 25 eventos en total
const pagina = (numero, total = 25) => ({
  datos: eventos((numero - 1) * 10 + 1, Math.min(numero * 10, total)),
  total,
  pagina: numero,
  tamano: 10
});

// Promesa que se resuelve o rechaza a mano, para controlar el orden de las respuestas
function pendiente() {
  const control = {};
  control.promesa = new Promise((resolve, reject) => {
    control.resolver = resolve;
    control.rechazar = reject;
  });
  return control;
}

describe('Store de eventos', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('la carga inicial guarda los 10 primeros eventos y el total', async () => {
    buscarEventos.mockResolvedValue(pagina(1));
    const store = useEventosStore();

    await store.cargarPrimera();

    expect(buscarEventos).toHaveBeenCalledWith({ pagina: 1, tamano: 10 });
    expect(store.eventos).toHaveLength(10);
    expect(store.total).toBe(25);
    expect(store.error).toBeNull();
    expect(store.hayMas).toBe(true);
  });

  it('mientras se hace la carga inicial, cargando es verdadero', async () => {
    const respuesta = pendiente();
    buscarEventos.mockReturnValue(respuesta.promesa);
    const store = useEventosStore();

    const carga = store.cargarPrimera();
    expect(store.cargando).toBe(true);
    respuesta.resolver(pagina(1));
    await carga;

    expect(store.cargando).toBe(false);
    expect(store.cargado).toBe(true);
  });

  it('sin eventos la lista queda vacía y no hay error', async () => {
    buscarEventos.mockResolvedValue({ datos: [], total: 0, pagina: 1, tamano: 10 });
    const store = useEventosStore();

    await store.cargarPrimera();

    expect(store.eventos).toEqual([]);
    expect(store.error).toBeNull();
    expect(store.cargado).toBe(true);
    expect(store.hayMas).toBe(false);
  });

  it('si falla la carga inicial hay error y la lista queda vacía', async () => {
    buscarEventos.mockRejectedValue(new Error('fallo'));
    const store = useEventosStore();

    await store.cargarPrimera();

    expect(store.error).toBe('No se han podido cargar los eventos');
    expect(store.eventos).toEqual([]);
    expect(store.cargando).toBe(false);
  });

  it('reintentar tras el error vuelve a pedir la página 1 y quita el error', async () => {
    buscarEventos.mockRejectedValueOnce(new Error('fallo')).mockResolvedValueOnce(pagina(1));
    const store = useEventosStore();
    await store.cargarPrimera();

    await store.cargarPrimera();

    expect(buscarEventos).toHaveBeenCalledTimes(2);
    expect(buscarEventos).toHaveBeenLastCalledWith({ pagina: 1, tamano: 10 });
    expect(store.error).toBeNull();
    expect(store.eventos).toHaveLength(10);
  });

  it('cargar más pide la página siguiente y añade los eventos al final', async () => {
    buscarEventos.mockResolvedValueOnce(pagina(1)).mockResolvedValueOnce(pagina(2));
    const store = useEventosStore();
    await store.cargarPrimera();

    await store.cargarMas();

    expect(buscarEventos).toHaveBeenLastCalledWith({ pagina: 2, tamano: 10 });
    expect(store.eventos.map((e) => e.id)).toEqual(eventos(1, 20).map((e) => e.id));
    expect(store.pagina).toBe(2);
  });

  it('cargar más no añade un evento que ya estaba en la lista', async () => {
    buscarEventos.mockResolvedValueOnce(pagina(1)).mockResolvedValueOnce({ datos: eventos(10, 19), total: 25, pagina: 2, tamano: 10 });
    const store = useEventosStore();
    await store.cargarPrimera();

    await store.cargarMas();

    const ids = store.eventos.map((e) => e.id);
    expect(ids).toHaveLength(19);
    expect(new Set(ids).size).toBe(19);
  });

  it('cuando ya están todos los eventos no pide más y hayMas es falso', async () => {
    buscarEventos
      .mockResolvedValueOnce(pagina(1))
      .mockResolvedValueOnce(pagina(2))
      .mockResolvedValueOnce(pagina(3));
    const store = useEventosStore();
    await store.cargarPrimera();
    await store.cargarMas();
    await store.cargarMas();
    expect(store.eventos).toHaveLength(25);
    expect(store.hayMas).toBe(false);

    await store.cargarMas();

    expect(buscarEventos).toHaveBeenCalledTimes(3);
  });

  it('cargar más mientras ya se está cargando no hace una segunda petición', async () => {
    const respuesta = pendiente();
    buscarEventos.mockResolvedValueOnce(pagina(1)).mockReturnValueOnce(respuesta.promesa);
    const store = useEventosStore();
    await store.cargarPrimera();

    const primera = store.cargarMas();
    await store.cargarMas();
    respuesta.resolver(pagina(2));
    await primera;

    expect(buscarEventos).toHaveBeenCalledTimes(2);
  });

  it('si falla una página adicional mantiene los eventos y activa errorMas', async () => {
    buscarEventos.mockResolvedValueOnce(pagina(1)).mockRejectedValueOnce(new Error('fallo'));
    const store = useEventosStore();
    await store.cargarPrimera();

    await store.cargarMas();

    expect(store.errorMas).toBe(true);
    expect(store.eventos).toHaveLength(10);
    expect(store.pagina).toBe(1);
    expect(store.cargandoMas).toBe(false);
  });

  it('reintentar tras fallar una página adicional vuelve a pedir esa página y añade los eventos', async () => {
    buscarEventos
      .mockResolvedValueOnce(pagina(1))
      .mockRejectedValueOnce(new Error('fallo'))
      .mockResolvedValueOnce(pagina(2));
    const store = useEventosStore();
    await store.cargarPrimera();
    await store.cargarMas();

    await store.cargarMas();

    expect(buscarEventos).toHaveBeenLastCalledWith({ pagina: 2, tamano: 10 });
    expect(store.errorMas).toBe(false);
    expect(store.eventos).toHaveLength(20);
  });

  it('actualizar pide la página 1 y sustituye la lista', async () => {
    buscarEventos
      .mockResolvedValueOnce(pagina(1))
      .mockResolvedValueOnce(pagina(2))
      .mockResolvedValueOnce({ datos: eventos(101, 110), total: 12, pagina: 1, tamano: 10 });
    const store = useEventosStore();
    await store.cargarPrimera();
    await store.cargarMas();

    const correcto = await store.actualizar();

    expect(correcto).toBe(true);
    expect(buscarEventos).toHaveBeenLastCalledWith({ pagina: 1, tamano: 10 });
    expect(store.eventos.map((e) => e.id)).toEqual(eventos(101, 110).map((e) => e.id));
    expect(store.total).toBe(12);
    expect(store.pagina).toBe(1);
    expect(store.refrescando).toBe(false);
  });

  it('después de actualizar, cargar más pide la página 2', async () => {
    buscarEventos.mockResolvedValue(pagina(1));
    const store = useEventosStore();
    await store.cargarPrimera();
    await store.actualizar();
    buscarEventos.mockResolvedValue(pagina(2));

    await store.cargarMas();

    expect(buscarEventos).toHaveBeenLastCalledWith({ pagina: 2, tamano: 10 });
    expect(store.eventos).toHaveLength(20);
  });

  it('si falla la actualización con eventos en la lista, los mantiene y devuelve false', async () => {
    buscarEventos.mockResolvedValueOnce(pagina(1)).mockRejectedValueOnce(new Error('fallo'));
    const store = useEventosStore();
    await store.cargarPrimera();

    const correcto = await store.actualizar();

    expect(correcto).toBe(false);
    expect(store.eventos).toHaveLength(10);
    expect(store.error).toBeNull();
    expect(store.refrescando).toBe(false);
  });

  it('si falla la actualización sin eventos, muestra el error de la carga inicial', async () => {
    buscarEventos.mockRejectedValue(new Error('fallo'));
    const store = useEventosStore();
    await store.cargarPrimera();

    await store.actualizar();

    expect(store.error).toBe('No se han podido cargar los eventos');
  });

  it('actualizar desde el listado vacío pasa a mostrar los eventos', async () => {
    buscarEventos.mockResolvedValueOnce({ datos: [], total: 0, pagina: 1, tamano: 10 }).mockResolvedValueOnce(pagina(1));
    const store = useEventosStore();
    await store.cargarPrimera();
    expect(store.eventos).toHaveLength(0);

    await store.actualizar();

    expect(store.eventos).toHaveLength(10);
    expect(store.hayMas).toBe(true);
  });

  it('actualizar desde el error de la carga inicial quita el error', async () => {
    buscarEventos.mockRejectedValueOnce(new Error('fallo')).mockResolvedValueOnce(pagina(1));
    const store = useEventosStore();
    await store.cargarPrimera();

    await store.actualizar();

    expect(store.error).toBeNull();
    expect(store.eventos).toHaveLength(10);
  });

  it('si se actualiza mientras se carga una página adicional, se descarta esa carga', async () => {
    const adicional = pendiente();
    buscarEventos
      .mockResolvedValueOnce(pagina(1))
      .mockReturnValueOnce(adicional.promesa)
      .mockResolvedValueOnce(pagina(1));
    const store = useEventosStore();
    await store.cargarPrimera();

    const cargaMas = store.cargarMas();
    await store.actualizar();
    adicional.resolver(pagina(2));
    await cargaMas;

    expect(store.eventos).toHaveLength(10);
    expect(store.pagina).toBe(1);
    expect(store.cargandoMas).toBe(false);
  });

  it('si se actualiza durante la carga inicial, el indicador de carga desaparece y se muestran los eventos', async () => {
    const inicial = pendiente();
    buscarEventos.mockReturnValueOnce(inicial.promesa).mockResolvedValueOnce(pagina(1));
    const store = useEventosStore();

    const carga = store.cargarPrimera();
    expect(store.cargando).toBe(true);
    await store.actualizar();
    inicial.resolver(pagina(1));
    await carga;

    expect(store.cargando).toBe(false);
    expect(store.cargado).toBe(true);
    expect(store.eventos).toHaveLength(10);
  });

  it('si falla la actualización durante la carga inicial, el indicador desaparece y sale el error', async () => {
    const inicial = pendiente();
    buscarEventos.mockReturnValueOnce(inicial.promesa).mockRejectedValueOnce(new Error('fallo'));
    const store = useEventosStore();

    const carga = store.cargarPrimera();
    await store.actualizar();
    inicial.resolver(pagina(1));
    await carga;

    expect(store.cargando).toBe(false);
    expect(store.error).toBe('No se han podido cargar los eventos');
  });

  it('si llegan respuestas desordenadas, solo se guarda la de la última petición', async () => {
    const lenta = pendiente();
    buscarEventos
      .mockReturnValueOnce(lenta.promesa)
      .mockResolvedValueOnce({ datos: eventos(101, 105), total: 5, pagina: 1, tamano: 10 });
    const store = useEventosStore();

    const primera = store.cargarPrimera();
    await store.cargarPrimera();
    lenta.resolver(pagina(1));
    await primera;

    expect(store.eventos.map((e) => e.id)).toEqual(eventos(101, 105).map((e) => e.id));
    expect(store.total).toBe(5);
    expect(store.cargando).toBe(false);
  });
});
