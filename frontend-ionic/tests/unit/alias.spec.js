import { describe, expect, test, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('@backend/services/auth.js', () => ({ login: vi.fn(), logout: vi.fn(), usuarioActual: vi.fn() }));
vi.mock('@backend/services/perfiles.js', () => ({ obtenerPerfil: vi.fn() }));

import { useSesionStore } from '@/stores/sesion.js';

describe('humo', () => {
  test('el store de sesion se importa con el alias @backend', () => {
    setActivePinia(createPinia());
    expect(useSesionStore().haySesion).toBe(false);
  });
});
