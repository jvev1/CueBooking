const NOMBRES_ESTADO = { abierto: 'Abierto', cerrado: 'Cerrado', completado: 'Completado' };

const dosCifras = (numero) => String(numero).padStart(2, '0');

/** Fecha en formato dd/mm/aaaa hh:mm, en la hora local del navegador. */
export function formatearFecha(fecha) {
  const valor = new Date(fecha);
  const dia = `${dosCifras(valor.getDate())}/${dosCifras(valor.getMonth() + 1)}/${valor.getFullYear()}`;
  const hora = `${dosCifras(valor.getHours())}:${dosCifras(valor.getMinutes())}`;
  return `${dia} ${hora}`;
}

export function nombreEstado(estado) {
  return NOMBRES_ESTADO[estado] ?? estado;
}

// Color del ion-badge según el estado del evento
const COLOR_ESTADO = { abierto: 'success', cerrado: 'warning', completado: 'medium' };

export function colorEstado(estado) {
  return COLOR_ESTADO[estado] ?? 'medium';
}

/** Presupuesto en euros (por ejemplo "1.500 €"), o "Sin indicar" si el evento no lo tiene. */
export function formatearPresupuesto(presupuesto) {
  if (presupuesto === null || presupuesto === undefined) return 'Sin indicar';
  const importe = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' }).format(
    presupuesto,
  );
  // Intl separa el importe y el símbolo con un espacio que no se parte: se cambia por uno normal
  return importe.replace(/\u00a0/g, ' ');
}

/**
 * Fecha en el formato que usa ion-datetime (aaaa-mm-ddThh:mm:00, en hora local),
 * a partir de una fecha ISO del backend o de un Date.
 */
export function fechaParaFormulario(fecha) {
  const valor = new Date(fecha);
  const dia = `${valor.getFullYear()}-${dosCifras(valor.getMonth() + 1)}-${dosCifras(valor.getDate())}`;
  return `${dia}T${dosCifras(valor.getHours())}:${dosCifras(valor.getMinutes())}:00`;
}

/** Duración de una propuesta en minutos (por ejemplo, "90 min"). */
export function formatearDuracion(minutos) {
  return `${minutos} min`;
}
