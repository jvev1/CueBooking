import { describe, expect, test } from 'vitest';
import { guardarErrorInicial, tomarErrorInicial } from '@/utils/errorInicial.js';

describe('humo', () => {
  test('error inicial se toma una sola vez', () => {
    guardarErrorInicial('fallo');
    expect(tomarErrorInicial()).toBe('fallo');
    expect(tomarErrorInicial()).toBe('');
  });
});
