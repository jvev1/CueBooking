import { describe, expect, it } from 'vitest';

import { ERROR_CONEXION, mensajeDeError } from '@/utils/errores.js';

describe('Mensaje de error de un servicio', () => {
  it('mantiene los mensajes en español del backend', () => {
    expect(mensajeDeError(new Error('Solo los organizadores pueden crear eventos'))).toBe(
      'Solo los organizadores pueden crear eventos',
    );
    expect(mensajeDeError(new Error('El título es obligatorio'))).toBe('El título es obligatorio');
  });

  it('cambia los fallos de red del navegador por un mensaje fijo', () => {
    expect(mensajeDeError(new TypeError('Failed to fetch'))).toBe(ERROR_CONEXION);
    expect(mensajeDeError(new Error('NetworkError when attempting to fetch resource.'))).toBe(ERROR_CONEXION);
    expect(mensajeDeError(new Error(''))).toBe(ERROR_CONEXION);
    expect(mensajeDeError(undefined)).toBe(ERROR_CONEXION);
  });
});
