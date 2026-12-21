import { supabase } from '../supabaseClient.js'
import { usuarioActual } from './auth.js'

/**
 * Guarda la suscripción push de este dispositivo para el usuario con sesión iniciada.
 * Si el endpoint ya estaba guardado (otro usuario en el mismo dispositivo), pasa a ser suya:
 * lo hace una función de la base de datos, porque con RLS no se puede modificar una fila ajena.
 * Recibe la suscripción tal como la devuelve `PushSubscription.toJSON()`.
 */
export async function guardarSuscripcion(suscripcion) {
  const usuario = await usuarioActual()
  if (!usuario) throw new Error('Debes iniciar sesión para activar los avisos')

  const { endpoint, keys } = suscripcion ?? {}
  if (!endpoint || !keys?.p256dh || !keys?.auth) throw new Error('La suscripción no es válida')

  const { error } = await supabase.rpc('guardar_suscripcion', {
    p_endpoint: endpoint,
    p_p256dh: keys.p256dh,
    p_auth: keys.auth
  })
  if (error) throw new Error(error.message)
}

/** Borra la suscripción de este dispositivo. Solo puede borrar las suyas (RLS). */
export async function borrarSuscripcion(endpoint) {
  const { error } = await supabase
    .from('push_suscripciones')
    .delete()
    .eq('endpoint', endpoint)
  if (error) throw new Error(error.message)
}

/** Indica si este dispositivo tiene su suscripción guardada para el usuario con sesión iniciada. */
export async function existeSuscripcion(endpoint) {
  const { data, error } = await supabase
    .from('push_suscripciones')
    .select('id')
    .eq('endpoint', endpoint)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data !== null
}
