import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';

vi.mock('@backend/services/auth.js', () => ({ login: vi.fn(), logout: vi.fn(), usuarioActual: vi.fn() }));
vi.mock('@backend/services/perfiles.js', () => ({ obtenerPerfil: vi.fn() }));

import * as auth from '@backend/services/auth.js';
import { obtenerPerfil } from '@backend/services/perfiles.js';
import { ERROR_CONEXION, useFormularioLogin } from '@/composables/useFormularioLogin.js';

const USUARIO = { id: 'u1', email: 'org@gmail.com' };
const PERFIL = { id: 'u1', nombre: 'Organizador Prueba', rol: 'organizador' };

function formularioRelleno(email = 'org@gmail.com', password = 'prueba123') {
  const formulario = useFormularioLogin();
  formulario.email.value = email;
  formulario.password.value = password;
  return formulario;
}

describe('useFormularioLogin', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('enviar vacío da errores en los campos y no llama al backend', async () => {
    const formulario = useFormularioLogin();

    const resultado = await formulario.enviar();

    expect(resultado.ok).toBe(false);
    expect(formulario.errores.value.email).toBeDefined();
    expect(formulario.errores.value.password).toBeDefined();
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('enviar dos veces seguidas solo llama una vez al backend', async () => {
    let terminar;
    auth.login.mockReturnValue(new Promise((resolve) => (terminar = resolve)));
    obtenerPerfil.mockResolvedValue(PERFIL);
    const formulario = formularioRelleno();

    const primero = formulario.enviar();
    expect(formulario.enviando.value).toBe(true);
    const segundo = await formulario.enviar();
    terminar(USUARIO);
    await primero;

    expect(segundo.ok).toBe(false);
    expect(auth.login).toHaveBeenCalledTimes(1);
    expect(formulario.enviando.value).toBe(false);
  });

  it('con la contraseña mal devuelve el mensaje, conserva el email y borra la contraseña', async () => {
    auth.login.mockRejectedValue(new Error('Email o contraseña incorrectos'));
    const formulario = formularioRelleno('org@gmail.com', 'mala123');

    const resultado = await formulario.enviar();

    expect(resultado).toEqual({ ok: false, mensaje: 'Email o contraseña incorrectos' });
    expect(formulario.email.value).toBe('org@gmail.com');
    expect(formulario.password.value).toBe('');
  });

  it('sin conexión con el servidor devuelve el mensaje y conserva email y contraseña', async () => {
    auth.login.mockRejectedValue(new Error(ERROR_CONEXION));
    const formulario = formularioRelleno('org@gmail.com', 'prueba123');

    const resultado = await formulario.enviar();

    expect(resultado).toEqual({ ok: false, mensaje: 'No se ha podido conectar con el servidor' });
    expect(formulario.email.value).toBe('org@gmail.com');
    expect(formulario.password.value).toBe('prueba123');
  });

  it('el error de un campo desaparece al escribir un valor válido y el otro se mantiene', async () => {
    const formulario = useFormularioLogin();
    await formulario.enviar();
    expect(formulario.errores.value.email).toBeDefined();

    formulario.email.value = 'org@gmail.com';
    await nextTick();

    expect(formulario.errores.value.email).toBeUndefined();
    expect(formulario.errores.value.password).toBeDefined();
  });

  it('escribir un valor todavía inválido mantiene el error del campo', async () => {
    const formulario = useFormularioLogin();
    await formulario.enviar();

    formulario.email.value = 'org@';
    await nextTick();

    expect(formulario.errores.value.email).toBe('El email no tiene un formato válido');
  });

  it('escribir antes del primer envío no muestra errores', async () => {
    const formulario = useFormularioLogin();

    formulario.email.value = 'org@';
    formulario.password.value = '12';
    await nextTick();

    expect(formulario.errores.value).toEqual({});
  });

  it('con datos correctos devuelve ok y no hay errores', async () => {
    auth.login.mockResolvedValue(USUARIO);
    obtenerPerfil.mockResolvedValue(PERFIL);
    const formulario = formularioRelleno();

    const resultado = await formulario.enviar();

    expect(resultado).toEqual({ ok: true });
    expect(formulario.errores.value).toEqual({});
    expect(auth.login).toHaveBeenCalledWith('org@gmail.com', 'prueba123');
  });
});
