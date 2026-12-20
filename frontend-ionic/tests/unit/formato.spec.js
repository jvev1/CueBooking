import { describe, expect, it } from 'vitest';

import {
  colorEstado,
  fechaParaFormulario,
  formatearDuracion,
  formatearFecha,
  formatearPresupuesto,
  nombreEstado,
} from '@/utils/formato.js';

describe('Formato', () => {
  it('formatea una fecha como dd/mm/aaaa hh:mm', () => {
    // Fecha en hora local para que el resultado no dependa de la zona horaria
    expect(formatearFecha(new Date(2027, 0, 5, 9, 7))).toBe('05/01/2027 09:07');
    expect(formatearFecha(new Date(2027, 11, 31, 23, 30).toISOString())).toBe('31/12/2027 23:30');
  });

  it('da el nombre de cada estado', () => {
    expect(nombreEstado('abierto')).toBe('Abierto');
    expect(nombreEstado('cerrado')).toBe('Cerrado');
    expect(nombreEstado('completado')).toBe('Completado');
  });

  it('da un color distinto a cada estado', () => {
    expect(colorEstado('abierto')).toBe('success');
    expect(colorEstado('cerrado')).toBe('warning');
    expect(colorEstado('completado')).toBe('medium');
  });

  it('formatea el presupuesto en euros y, si no hay, como "Sin indicar"', () => {
    expect(formatearPresupuesto(1500)).toBe('1.500,00 €');
    expect(formatearPresupuesto(250.5)).toBe('250,50 €');
    expect(formatearPresupuesto(0)).toBe('0,00 €');
    expect(formatearPresupuesto(null)).toBe('Sin indicar');
    expect(formatearPresupuesto(undefined)).toBe('Sin indicar');
  });

  it('pasa una fecha al formato de ion-datetime, en hora local', () => {
    expect(fechaParaFormulario(new Date(2027, 0, 5, 9, 7))).toBe('2027-01-05T09:07:00');
    expect(fechaParaFormulario(new Date(2027, 11, 31, 23, 30).toISOString())).toBe('2027-12-31T23:30:00');
  });

  it('formatea la duración en minutos', () => {
    expect(formatearDuracion(90)).toBe('90 min');
    expect(formatearDuracion(1)).toBe('1 min');
  });
});
