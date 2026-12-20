import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('@backend/services/eventos.js', () => ({ buscarEventos: vi.fn() }));
vi.mock('@backend/services/perfiles.js', () => ({ obtenerPerfil: vi.fn() }));
vi.mock('@backend/services/propuestas.js', () => ({
  enviarPropuesta: vi.fn(),
  listarMisPropuestas: vi.fn(),
  retirarPropuesta: vi.fn(),
}));

import { buscarEventos } from '@backend/services/eventos.js';
import { obtenerPerfil } from '@backend/services/perfiles.js';
import { enviarPropuesta, listarMisPropuestas, retirarPropuesta } from '@backend/services/propuestas.js';
import { usePropuestasStore } from '@/stores/propuestas.js';

const propuesta = (id, eventoId = `e${id}`) => ({ id: `p${id}`, evento_id: eventoId, dj_id: `dj${id}`, precio: 100 });

// Promesa que se resuelve o rechaza a mano, para controlar el orden de las respuestas
function pendiente() {
  const control = {};
  control.promesa = new Promise((resolve, reject) => {
    control.resolver = resolve;
    control.rechazar = reject;
  });
  return control;
}

const DIA = 24 * 60 * 60 * 1000;
const evento = (id, { estado = 'abierto', dias = 10 } = {}) => ({
  id,
  titulo: `Evento ${id}`,
  estado,
  fecha: new Date(Date.now() + dias * DIA).toISOString(),
});

describe('Store de propuestas', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  describe('cargar', () => {
    it('guarda la lista y no hay error', async () => {
      listarMisPropuestas.mockResolvedValue([propuesta(1), propuesta(2)]);
      const store = usePropuestasStore();

      await store.cargar();

      expect(store.propuestas).toHaveLength(2);
      expect(store.error).toBeNull();
      expect(store.cargando).toBe(false);
      expect(store.cargado).toBe(true);
    });

    it('mientras se carga, cargando es verdadero', async () => {
      const carga = pendiente();
      listarMisPropuestas.mockReturnValue(carga.promesa);
      const store = usePropuestasStore();

      const promesa = store.cargar();
      expect(store.cargando).toBe(true);
      carga.resolver([]);
      await promesa;

      expect(store.cargando).toBe(false);
    });

    it('con la lista vacía, la lista queda vacía y cargado es verdadero', async () => {
      listarMisPropuestas.mockResolvedValue([]);
      const store = usePropuestasStore();

      await store.cargar();

      expect(store.propuestas).toEqual([]);
      expect(store.cargado).toBe(true);
      expect(store.error).toBeNull();
    });

    it('si falla, el error es "No se han podido cargar las propuestas" y la lista queda vacía', async () => {
      listarMisPropuestas.mockRejectedValue(new Error('Failed to fetch'));
      const store = usePropuestasStore();

      await store.cargar();

      expect(store.error).toBe('No se han podido cargar las propuestas');
      expect(store.propuestas).toEqual([]);
      expect(store.cargando).toBe(false);
    });

    it('vacía la lista anterior al empezar, para no mostrar las propuestas de otro usuario', async () => {
      const carga = pendiente();
      listarMisPropuestas.mockReturnValue(carga.promesa);
      const store = usePropuestasStore();
      store.propuestas = [propuesta(1)];
      store.cargado = true;

      const promesa = store.cargar();

      expect(store.propuestas).toEqual([]);
      carga.resolver([]);
      await promesa;
    });

    it('quita la marca de desactualizado', async () => {
      listarMisPropuestas.mockResolvedValue([]);
      const store = usePropuestasStore();
      store.desactualizado = true;

      await store.cargar();

      expect(store.desactualizado).toBe(false);
    });
  });

  describe('actualizar', () => {
    it('sustituye la lista', async () => {
      listarMisPropuestas.mockResolvedValue([propuesta(2)]);
      const store = usePropuestasStore();
      store.propuestas = [propuesta(1)];

      const correcto = await store.actualizar();

      expect(correcto).toBe(true);
      expect(store.propuestas.map((p) => p.id)).toEqual(['p2']);
      expect(store.refrescando).toBe(false);
    });

    it('si falla con propuestas en la lista, las mantiene y devuelve false', async () => {
      listarMisPropuestas.mockRejectedValue(new Error('Failed to fetch'));
      const store = usePropuestasStore();
      store.propuestas = [propuesta(1)];

      const correcto = await store.actualizar();

      expect(correcto).toBe(false);
      expect(store.propuestas).toHaveLength(1);
      expect(store.error).toBeNull();
    });

    it('si falla sin propuestas, el error es "No se han podido cargar las propuestas"', async () => {
      listarMisPropuestas.mockRejectedValue(new Error('Failed to fetch'));
      const store = usePropuestasStore();

      const correcto = await store.actualizar();

      expect(correcto).toBe(true);
      expect(store.error).toBe('No se han podido cargar las propuestas');
    });

    it('con respuestas desordenadas, solo se guarda la de la última petición', async () => {
      const primera = pendiente();
      listarMisPropuestas.mockReturnValueOnce(primera.promesa).mockResolvedValueOnce([propuesta(2)]);
      const store = usePropuestasStore();

      const carga = store.cargar();
      await store.actualizar();
      primera.resolver([propuesta(1)]);
      await carga;

      expect(store.propuestas.map((p) => p.id)).toEqual(['p2']);
      expect(store.cargando).toBe(false);
    });
  });

  describe('enviar y retirar', () => {
    it('enviar llama al servicio, sube los cambios y marca la lista como desactualizada', async () => {
      enviarPropuesta.mockResolvedValue({ id: 'nueva' });
      const store = usePropuestasStore();

      const creada = await store.enviarPropuesta('e1', { precio: 100, duracion_minutos: 60, descripcion: null });

      expect(enviarPropuesta).toHaveBeenCalledWith('e1', { precio: 100, duracion_minutos: 60, descripcion: null });
      expect(creada.id).toBe('nueva');
      expect(store.cambios).toBe(1);
      expect(store.desactualizado).toBe(true);
    });

    it('si falla enviar, lanza el error y no sube los cambios ni marca la lista', async () => {
      enviarPropuesta.mockRejectedValue(new Error('Ya has enviado una propuesta a este evento'));
      const store = usePropuestasStore();

      await expect(store.enviarPropuesta('e1', {})).rejects.toThrow('Ya has enviado');
      expect(store.cambios).toBe(0);
      expect(store.desactualizado).toBe(false);
    });

    it('retirar llama al servicio, la quita de la lista, sube los cambios y marca la lista', async () => {
      retirarPropuesta.mockResolvedValue();
      const store = usePropuestasStore();
      store.propuestas = [propuesta(1), propuesta(2)];

      await store.retirarPropuesta('p1');

      expect(retirarPropuesta).toHaveBeenCalledWith('p1');
      expect(store.propuestas.map((p) => p.id)).toEqual(['p2']);
      expect(store.cambios).toBe(1);
      expect(store.desactualizado).toBe(true);
    });

    it('si falla retirar, lanza el error y la propuesta sigue en la lista', async () => {
      retirarPropuesta.mockRejectedValue(new Error('Propuesta no encontrada o no tienes permiso para retirarla'));
      const store = usePropuestasStore();
      store.propuestas = [propuesta(1)];

      await expect(store.retirarPropuesta('p1')).rejects.toThrow('no tienes permiso');
      expect(store.propuestas).toHaveLength(1);
      expect(store.cambios).toBe(0);
      expect(store.desactualizado).toBe(false);
    });
  });

  describe('nombres de los DJ', () => {
    it('guarda el nombre de cada DJ sin volver a pedir los que ya están', async () => {
      obtenerPerfil.mockImplementation(async (id) => ({ nombre: `Nombre ${id}` }));
      const store = usePropuestasStore();

      await store.cargarNombresDj(['dj1', 'dj2', 'dj1']);
      await store.cargarNombresDj(['dj1', 'dj3']);

      expect(store.nombresDj).toEqual({ dj1: 'Nombre dj1', dj2: 'Nombre dj2', dj3: 'Nombre dj3' });
      expect(obtenerPerfil).toHaveBeenCalledTimes(3);
    });

    it('si falla el perfil de un DJ, no lanza error y los demás se guardan', async () => {
      obtenerPerfil.mockImplementation(async (id) => {
        if (id === 'dj1') throw new Error('Failed to fetch');
        return { nombre: 'Otro' };
      });
      const store = usePropuestasStore();

      await expect(store.cargarNombresDj(['dj1', 'dj2'])).resolves.toBeUndefined();
      expect(store.nombresDj).toEqual({ dj2: 'Otro' });
    });
  });

  describe('eventos disponibles', () => {
    it('solo devuelve los abiertos, de fecha futura y sin propuesta del DJ', async () => {
      listarMisPropuestas.mockResolvedValue([propuesta(1, 'e2')]);
      buscarEventos.mockResolvedValue({
        datos: [
          evento('e1'),
          evento('e2'),
          evento('e3', { estado: 'cerrado' }),
          evento('e4', { estado: 'completado' }),
          evento('e5', { dias: -3 }),
          evento('e6'),
        ],
      });
      const store = usePropuestasStore();

      const disponibles = await store.cargarEventosDisponibles();

      expect(disponibles.map((e) => e.id)).toEqual(['e1', 'e6']);
      expect(buscarEventos).toHaveBeenCalledWith(expect.objectContaining({ pagina: 1, tamano: 50 }));
    });

    it('con las propuestas sin cargar, las carga antes para poder filtrar', async () => {
      listarMisPropuestas.mockResolvedValue([propuesta(1, 'e1')]);
      buscarEventos.mockResolvedValue({ datos: [evento('e1'), evento('e2')] });
      const store = usePropuestasStore();

      const disponibles = await store.cargarEventosDisponibles();

      expect(listarMisPropuestas).toHaveBeenCalledTimes(1);
      expect(disponibles.map((e) => e.id)).toEqual(['e2']);
    });

    it('con las propuestas ya cargadas, no las vuelve a pedir', async () => {
      buscarEventos.mockResolvedValue({ datos: [evento('e1')] });
      const store = usePropuestasStore();
      store.cargado = true;

      await store.cargarEventosDisponibles();

      expect(listarMisPropuestas).not.toHaveBeenCalled();
    });

    it('si falla la carga de eventos, lanza el error', async () => {
      buscarEventos.mockRejectedValue(new Error('Failed to fetch'));
      const store = usePropuestasStore();
      store.cargado = true;

      await expect(store.cargarEventosDisponibles()).rejects.toThrow('No se han podido cargar los eventos');
    });

    it('si fallan las propuestas, no se puede filtrar y lanza el error', async () => {
      listarMisPropuestas.mockRejectedValue(new Error('Failed to fetch'));
      const store = usePropuestasStore();

      await expect(store.cargarEventosDisponibles()).rejects.toThrow('No se han podido cargar las propuestas');
      expect(buscarEventos).not.toHaveBeenCalled();
    });

    it('si la carga anterior de propuestas falló, la repite y puede recuperarse', async () => {
      listarMisPropuestas.mockRejectedValueOnce(new Error('Failed to fetch')).mockResolvedValueOnce([propuesta(1, 'e1')]);
      buscarEventos.mockResolvedValue({ datos: [evento('e1'), evento('e2')] });
      const store = usePropuestasStore();

      await expect(store.cargarEventosDisponibles()).rejects.toThrow('No se han podido cargar las propuestas');
      const disponibles = await store.cargarEventosDisponibles();

      expect(disponibles.map((e) => e.id)).toEqual(['e2']);
      expect(store.error).toBeNull();
    });
  });
});
