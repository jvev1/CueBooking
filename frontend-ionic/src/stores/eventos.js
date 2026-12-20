import { defineStore } from 'pinia';

import {
  buscarEventos,
  crearEvento,
  eliminarEvento,
  modificarEvento,
  obtenerEvento,
} from '@backend/services/eventos.js';

export const TAMANO_PAGINA = 10;

const ERROR_CARGA = 'No se han podido cargar los eventos';
const ERROR_EVENTO = 'No se ha podido cargar el evento';
const NO_ENCONTRADO = 'Evento no encontrado';
// Un id que no tiene forma de uuid no puede existir (y Postgres daría un error de formato)
const ES_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Número de la última petición. Si llega una respuesta de una petición anterior (por ejemplo,
// al actualizar mientras se cargaba otra página), se ignora: solo vale la de la última.
let ultimaPeticion = 0;
// Lo mismo para el evento del detalle
let ultimaPeticionEvento = 0;

/**
 * Estado compartido del listado de eventos. A diferencia del de frontend-vue, que guarda
 * una sola página, aquí se acumulan los eventos de las páginas cargadas (scroll infinito).
 */
export const useEventosStore = defineStore('eventos', {
  state: () => ({
    eventos: [],
    total: 0,
    // Última página cargada (0 si todavía no hay ninguna)
    pagina: 0,
    tamano: TAMANO_PAGINA,
    // Si ya ha terminado la primera carga (bien o mal), para no mostrar "vacío" antes de tiempo
    cargado: false,
    // Carga inicial, carga de una página adicional y actualización
    cargando: false,
    cargandoMas: false,
    refrescando: false,
    error: null,
    errorMas: false,
    // Evento del detalle y de la edición (con sus propuestas)
    evento: null,
    cargandoEvento: false,
    errorEvento: null,
    // Se activa al crear, modificar o eliminar un evento: el listado se vuelve a cargar al mostrarse
    listadoDesactualizado: false
  }),

  getters: {
    hayMas: (state) => state.pagina > 0 && state.pagina * state.tamano < state.total
  },

  actions: {
    /** Carga inicial y "Reintentar" del error de la carga inicial: empieza el listado de cero. */
    async cargarPrimera() {
      const peticion = ++ultimaPeticion;
      this.listadoDesactualizado = false;
      this.eventos = [];
      this.total = 0;
      this.pagina = 0;
      this.cargado = false;
      this.cargando = true;
      this.cargandoMas = false;
      this.refrescando = false;
      this.error = null;
      this.errorMas = false;

      try {
        const resultado = await buscarEventos({ pagina: 1, tamano: this.tamano });
        if (peticion !== ultimaPeticion) return;
        this.eventos = resultado.datos;
        this.total = resultado.total;
        this.pagina = 1;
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
     * Carga la página siguiente y la añade al final, sin repetir los eventos que ya están.
     * Si falla, se mantiene lo cargado y errorMas pide un "Reintentar", que vuelve a llamar aquí.
     */
    async cargarMas() {
      if (this.cargando || this.cargandoMas || this.refrescando || !this.hayMas) return;

      const peticion = ++ultimaPeticion;
      this.cargandoMas = true;
      this.errorMas = false;

      try {
        const resultado = await buscarEventos({ pagina: this.pagina + 1, tamano: this.tamano });
        if (peticion !== ultimaPeticion) return;
        // Si se ha creado un evento mientras tanto, las páginas se desplazan y alguno puede repetirse
        const ids = new Set(this.eventos.map((evento) => evento.id));
        this.eventos = [...this.eventos, ...resultado.datos.filter((evento) => !ids.has(evento.id))];
        this.total = resultado.total;
        this.pagina += 1;
      } catch {
        if (peticion !== ultimaPeticion) return;
        this.errorMas = true;
      } finally {
        if (peticion === ultimaPeticion) this.cargandoMas = false;
      }
    },

    /**
     * Pull to refresh: vuelve a cargar la primera página y sustituye la lista. Devuelve false si
     * falla y se mantiene la lista que había, para que la pantalla avise con un toast. Si no había
     * eventos, el fallo se muestra como el error de la carga inicial.
     */
    async actualizar() {
      const peticion = ++ultimaPeticion;
      this.listadoDesactualizado = false;
      this.refrescando = true;
      // Se descarta la carga de una página adicional que estuviera en curso
      this.cargandoMas = false;

      try {
        const resultado = await buscarEventos({ pagina: 1, tamano: this.tamano });
        if (peticion !== ultimaPeticion) return true;
        this.eventos = resultado.datos;
        this.total = resultado.total;
        this.pagina = 1;
        this.error = null;
        this.errorMas = false;
        return true;
      } catch {
        if (peticion !== ultimaPeticion) return true;
        if (this.eventos.length > 0) return false;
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

    /** Carga el evento del detalle. Si no existe, errorEvento es "Evento no encontrado". */
    async cargarEvento(id) {
      const peticion = ++ultimaPeticionEvento;
      this.evento = null;
      this.errorEvento = null;

      if (!ES_UUID.test(id)) {
        this.errorEvento = NO_ENCONTRADO;
        this.cargandoEvento = false;
        return;
      }

      this.cargandoEvento = true;
      try {
        const evento = await obtenerEvento(id);
        if (peticion !== ultimaPeticionEvento) return;
        this.evento = evento;
      } catch (error) {
        if (peticion !== ultimaPeticionEvento) return;
        this.errorEvento = error.message === NO_ENCONTRADO ? NO_ENCONTRADO : ERROR_EVENTO;
      } finally {
        if (peticion === ultimaPeticionEvento) this.cargandoEvento = false;
      }
    },

    // Crear, modificar y eliminar lanzan el error del servicio para que la pantalla muestre su mensaje.
    // Solo si van bien se marca el listado como desactualizado.

    async crearEvento(datos) {
      const creado = await crearEvento(datos);
      this.listadoDesactualizado = true;
      return creado;
    },

    async modificarEvento(id, datos) {
      const modificado = await modificarEvento(id, datos);
      if (this.evento?.id === id) this.evento = { ...modificado, propuestas: this.evento.propuestas };
      this.listadoDesactualizado = true;
      return modificado;
    },

    async eliminarEvento(id) {
      await eliminarEvento(id);
      if (this.evento?.id === id) this.evento = null;
      this.listadoDesactualizado = true;
    }
  }
});
