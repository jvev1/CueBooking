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

async function irA(ruta, { conSesion, rol = 'organizador' }) {
  if (conSesion) {
    const sesion = useSesionStore();
    sesion.usuario = { id: 'u1' };
    sesion.perfil = { rol };
  }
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

  it('con un organizador, /eventos/nuevo muestra el formulario', async () => {
    expect(await irA('/eventos/nuevo', { conSesion: true, rol: 'organizador' })).toBe('/eventos/nuevo');
  });

  it('con un DJ, /eventos/nuevo redirige a /eventos', async () => {
    expect(await irA('/eventos/nuevo', { conSesion: true, rol: 'dj' })).toBe('/eventos');
  });

  it('sin sesión, /eventos/nuevo redirige a /login', async () => {
    expect(await irA('/eventos/nuevo', { conSesion: false })).toBe('/login');
  });

  it('sin sesión, /eventos/:id/editar redirige a /login', async () => {
    expect(await irA('/eventos/abc/editar', { conSesion: false })).toBe('/login');
  });

  it('con sesión, /eventos/:id/editar se abre (el evento lo comprueba la pantalla)', async () => {
    expect(await irA('/eventos/abc/editar', { conSesion: true, rol: 'dj' })).toBe('/eventos/abc/editar');
  });

  it('con un DJ, /propuestas muestra la pantalla', async () => {
    expect(await irA('/propuestas', { conSesion: true, rol: 'dj' })).toBe('/propuestas');
  });

  it('con un organizador, /propuestas muestra la pantalla', async () => {
    expect(await irA('/propuestas', { conSesion: true, rol: 'organizador' })).toBe('/propuestas');
  });

  it('sin sesión, /propuestas redirige a /login', async () => {
    expect(await irA('/propuestas', { conSesion: false })).toBe('/login');
  });

  it('con un DJ, /propuestas/nueva muestra el formulario', async () => {
    expect(await irA('/propuestas/nueva', { conSesion: true, rol: 'dj' })).toBe('/propuestas/nueva');
  });

  it('con un organizador, /propuestas/nueva redirige a /propuestas', async () => {
    expect(await irA('/propuestas/nueva', { conSesion: true, rol: 'organizador' })).toBe('/propuestas');
  });

  it('sin sesión, /propuestas/nueva redirige a /login', async () => {
    expect(await irA('/propuestas/nueva', { conSesion: false })).toBe('/login');
  });

  it('con sesión, / redirige a /eventos y sin sesión a /login', async () => {
    expect(await irA('/', { conSesion: true })).toBe('/eventos');
    setActivePinia(createPinia());
    expect(await irA('/', { conSesion: false })).toBe('/login');
  });
});
