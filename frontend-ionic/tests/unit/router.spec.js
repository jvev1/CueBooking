import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';

vi.mock('@backend/services/auth.js', () => ({ login: vi.fn(), logout: vi.fn(), usuarioActual: vi.fn() }));
vi.mock('@backend/services/perfiles.js', () => ({ obtenerPerfil: vi.fn() }));

import { guardaSesion, routes } from '@/router/index.js';
import { useSesionStore } from '@/stores/sesion.js';

// Mismas rutas y misma guarda que la app, pero con historial en memoria
function crearRouter() {
  const router = createRouter({ history: createMemoryHistory(), routes });
  router.beforeEach(guardaSesion);
  return router;
}

async function irA(ruta, { conSesion }) {
  if (conSesion) useSesionStore().usuario = { id: 'u1' };
  const router = crearRouter();
  await router.push(ruta);
  return router.currentRoute.value.path;
}

describe('Router y guarda de sesión', () => {
  beforeEach(() => setActivePinia(createPinia()));

  it('sin sesión, /eventos redirige a /login', async () => {
    expect(await irA('/eventos', { conSesion: false })).toBe('/login');
  });

  it('sin sesión, /login muestra el login', async () => {
    expect(await irA('/login', { conSesion: false })).toBe('/login');
  });

  it('con sesión, /eventos muestra el listado', async () => {
    expect(await irA('/eventos', { conSesion: true })).toBe('/eventos');
  });

  it('con sesión, /login redirige a /eventos', async () => {
    expect(await irA('/login', { conSesion: true })).toBe('/eventos');
  });

  it('sin sesión, /eventos/:id redirige a /login', async () => {
    expect(await irA('/eventos/abc', { conSesion: false })).toBe('/login');
  });

  it('con sesión, /eventos/:id muestra el detalle', async () => {
    expect(await irA('/eventos/abc', { conSesion: true })).toBe('/eventos/abc');
  });

  it('con sesión, / redirige a /eventos', async () => {
    expect(await irA('/', { conSesion: true })).toBe('/eventos');
  });

  it('sin sesión, / redirige a /login', async () => {
    expect(await irA('/', { conSesion: false })).toBe('/login');
  });

  it('una ruta que no existe redirige a / y de ahí a /eventos con sesión', async () => {
    expect(await irA('/no-existe', { conSesion: true })).toBe('/eventos');
  });

  it('una ruta que no existe sin sesión acaba en /login', async () => {
    expect(await irA('/no-existe', { conSesion: false })).toBe('/login');
  });
});
