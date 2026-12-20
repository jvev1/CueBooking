import { defineStore } from 'pinia';

import { buscarEventos } from '@backend/services/eventos.js';
import { obtenerPerfil } from '@backend/services/perfiles.js';
import { enviarPropuesta, listarMisPropuestas, retirarPropuesta } from '@backend/services/propuestas.js';

const ERROR_CARGA = 'No se han podido cargar las propuestas';
const ERROR_CARGA_EVENTOS = 'No se han podido cargar los eventos';
// Eventos que se piden para el selector del formulario (el tamaño máximo de página del servicio)
const EVENTOS_SELECTOR = 50;

// Número de la última petición de carga o actualización: la respuesta de una anterior se ignora
let ultimaPeticion = 0;

/**
 * Estado compartido de las propuestas del usuario: las que ha enviado un DJ o las que han recibido
 * los eventos de un organizador (lo decide RLS en el backend, aquí llegan las que correspondan).
 */
export const usePropuestasStore = defineStore('propuestas', {
  state: () => ({
    propuestas: [],
    cargado: false,
    cargando: false,
    refrescando: false,
    error: null,
    // Se activa al enviar o retirar una propuesta: el listado se vuelve a cargar al mostrarse
    desactualizado: false,
    // Sube con cada propuesta enviada o retirada. El detalle de un evento lo compara con el valor
    // que vio al cargarse para saber si sus propuestas han cambiado (puede estar abierto en el otro tab).
    cambios: 0,
    // id del DJ → nombre, para que el organizador vea quién envió cada propuesta
    nombresDj: {},
  }),

  actions: {
    /** Carga inicial y "Reintentar": se vacía la lista antes, para no mostrar las propuestas de otro usuario. */
    async cargar() {
      const peticion = ++ultimaPeticion;
      this.propuestas = [];
      this.cargado = false;
      this.cargando = true;
      this.refrescando = false;
      this.error = null;
      this.desactualizado = false;

      try {
        const propuestas = await listarMisPropuestas();
        if (peticion !== ultimaPeticion) return;
        this.propuestas = propuestas;
      } catch {
        if (peticion !== ultimaPeticion) return;
        this.error = ERROR_CARGA;
      } finally {
        if (peticion === ultimaPeticion) {
          this.cargando = false;
          this.cargado = true;
        }
      }
    },

    /**
     * Pull to refresh. Devuelve false si falla y se mantiene la lista que había, para que la pantalla
     * avise con un toast. Si no había propuestas, el fallo se muestra como el error de la carga.
     */
    async actualizar() {
      const peticion = ++ultimaPeticion;
      this.refrescando = true;
      this.desactualizado = false;

      try {
        const propuestas = await listarMisPropuestas();
        if (peticion !== ultimaPeticion) return true;
        this.propuestas = propuestas;
        this.error = null;
        return true;
      } catch {
        if (peticion !== ultimaPeticion) return true;
        if (this.propuestas.length > 0) return false;
        this.error = ERROR_CARGA;
        return true;
      } finally {
        if (peticion === ultimaPeticion) {
          this.refrescando = false;
          // Si se actualizó durante la carga inicial, esa carga queda descartada y ya no apaga el indicador
          this.cargando = false;
          this.cargado = true;
        }
      }
    },

    /** Pide el nombre de los DJ que todavía no se conocen. Sin el nombre, la propuesta se muestra igual. */
    async cargarNombresDj(ids) {
      const pendientes = [...new Set(ids)].filter((id) => !(id in this.nombresDj));
      await Promise.all(
        pendientes.map(async (id) => {
          try {
            const perfil = await obtenerPerfil(id);
            if (perfil?.nombre) this.nombresDj = { ...this.nombresDj, [id]: perfil.nombre };
          } catch {
            // Se muestra la propuesta sin el nombre
          }
        }),
      );
    },

    // Enviar y retirar lanzan el error del servicio para que la pantalla muestre su mensaje.
    // Solo si van bien se marca el listado como desactualizado.

    async enviarPropuesta(eventoId, datos) {
      const propuesta = await enviarPropuesta(eventoId, datos);
      this.cambios += 1;
      this.desactualizado = true;
      return propuesta;
    },

    async retirarPropuesta(id) {
      await retirarPropuesta(id);
      this.propuestas = this.propuestas.filter((propuesta) => propuesta.id !== id);
      this.cambios += 1;
      this.desactualizado = true;
    },

    /**
     * Eventos a los que el DJ puede enviar una propuesta: abiertos, con fecha futura y sin una
     * propuesta suya. Si todavía no se han cargado sus propuestas, se cargan antes para poder filtrar.
     * Si falla, el error dice qué ha fallado: las propuestas o los eventos.
     */
    async cargarEventosDisponibles() {
      // Si la carga anterior falló, se vuelve a intentar: así "Reintentar" puede arreglarlo
      if (!this.cargado || this.error) await this.cargar();
      if (this.error) throw new Error(this.error);

      const ahora = new Date();
      let resultado;
      try {
        resultado = await buscarEventos({ pagina: 1, tamano: EVENTOS_SELECTOR, desde: ahora.toISOString() });
      } catch {
        // Así la pantalla puede mostrar el mensaje del error, que dice qué ha fallado (eventos o propuestas)
        throw new Error(ERROR_CARGA_EVENTOS);
      }
      const conPropuesta = new Set(this.propuestas.map((propuesta) => propuesta.evento_id));
      return resultado.datos.filter(
        (evento) => evento.estado === 'abierto' && new Date(evento.fecha) > ahora && !conPropuesta.has(evento.id),
      );
    },
  },
});
