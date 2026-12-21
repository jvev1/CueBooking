import { describe, it, expect, vi, beforeEach } from 'vitest'

// Sin Supabase real: el cliente se sustituye por uno que guarda las llamadas
const { supabase, usuarioActual } = vi.hoisted(() => ({
  supabase: { rpc: vi.fn(), from: vi.fn() },
  usuarioActual: vi.fn()
}))
vi.mock('../src/supabaseClient.js', () => ({ supabase }))
vi.mock('../src/services/auth.js', () => ({ usuarioActual }))

const { guardarSuscripcion, borrarSuscripcion, existeSuscripcion } = await import('../src/services/suscripciones.js')

const suscripcion = { endpoint: 'https://push.example/abc', keys: { p256dh: 'clave-p', auth: 'clave-a' } }

describe('Suscripciones push (con Supabase simulado)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    usuarioActual.mockResolvedValue({ id: 'usuario-1' })
    supabase.rpc.mockResolvedValue({ error: null })
  })

  it('guarda la suscripción con la función de la base de datos, que la hace del usuario de la sesión', async () => {
    await guardarSuscripcion(suscripcion)

    expect(supabase.rpc).toHaveBeenCalledWith('guardar_suscripcion', {
      p_endpoint: 'https://push.example/abc',
      p_p256dh: 'clave-p',
      p_auth: 'clave-a'
    })
  })

  it('guardar el mismo endpoint otra vez no falla (la función hace upsert)', async () => {
    await guardarSuscripcion(suscripcion)
    await expect(guardarSuscripcion(suscripcion)).resolves.toBeUndefined()
    expect(supabase.rpc).toHaveBeenCalledTimes(2)
  })

  it('sin sesión lanza un error comprensible y no llama a la base de datos', async () => {
    usuarioActual.mockResolvedValue(null)

    await expect(guardarSuscripcion(suscripcion)).rejects.toThrow('Debes iniciar sesión para activar los avisos')
    expect(supabase.rpc).not.toHaveBeenCalled()
  })

  it.each([undefined, {}, { endpoint: 'https://x' }, { endpoint: 'https://x', keys: { p256dh: 'a' } }])(
    'rechaza una suscripción incompleta: %j',
    async (incompleta) => {
      await expect(guardarSuscripcion(incompleta)).rejects.toThrow('La suscripción no es válida')
      expect(supabase.rpc).not.toHaveBeenCalled()
    }
  )

  it('si falla la base de datos lanza el error con su mensaje', async () => {
    supabase.rpc.mockResolvedValue({ error: { message: 'fallo de base de datos' } })

    await expect(guardarSuscripcion(suscripcion)).rejects.toThrow('fallo de base de datos')
  })

  it('borra la suscripción por endpoint', async () => {
    const eq = vi.fn().mockResolvedValue({ error: null })
    const borrar = vi.fn(() => ({ eq }))
    supabase.from.mockReturnValue({ delete: borrar })

    await borrarSuscripcion('https://push.example/abc')

    expect(supabase.from).toHaveBeenCalledWith('push_suscripciones')
    expect(eq).toHaveBeenCalledWith('endpoint', 'https://push.example/abc')
  })

  it('si falla el borrado lanza el error', async () => {
    const eq = vi.fn().mockResolvedValue({ error: { message: 'no se puede borrar' } })
    supabase.from.mockReturnValue({ delete: () => ({ eq }) })

    await expect(borrarSuscripcion('x')).rejects.toThrow('no se puede borrar')
  })

  it.each([
    [{ id: 'a' }, true],
    [null, false]
  ])('existeSuscripcion con la fila %j devuelve %s', async (fila, esperado) => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: fila, error: null })
    supabase.from.mockReturnValue({ select: () => ({ eq: () => ({ maybeSingle }) }) })

    expect(await existeSuscripcion('x')).toBe(esperado)
  })
})
