import { describe, expect, it } from 'vitest';

import { guardarErrorInicial, tomarErrorInicial } from '@/utils/errorInicial.js';

describe('errorInicial', () => {
  it('el error guardado se toma una sola vez', () => {
    guardarErrorInicial('Perfil no encontrado');
    expect(tomarErrorInicial()).toBe('Perfil no encontrado');
    expect(tomarErrorInicial()).toBe('');
  });
});
