// Edge Function de la iteración 17.
// La llama un Database Webhook cuando se inserta una fila en `propuestas`, y avisa con un push
// al organizador del evento en todos los dispositivos en los que tiene los avisos activados.
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3'

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT')!,
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!
)

function responder(estado: number, cuerpo: Record<string, unknown>) {
  return new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } })
}

Deno.serve(async (peticion) => {
  // Solo el webhook, que conoce el secreto compartido
  if (peticion.headers.get('x-webhook-secret') !== Deno.env.get('WEBHOOK_SECRET')) {
    return responder(401, { error: 'No autorizado' })
  }

  const aviso = await peticion.json()
  const propuesta = aviso?.record
  if (aviso?.type !== 'INSERT' || aviso?.table !== 'propuestas' || !propuesta) {
    return responder(200, { enviados: 0 })
  }

  const { data: evento } = await supabase
    .from('eventos')
    .select('id, titulo, organizador_id')
    .eq('id', propuesta.evento_id)
    .maybeSingle()
  const { data: dj } = await supabase.from('perfiles').select('nombre').eq('id', propuesta.dj_id).maybeSingle()
  if (!evento) return responder(200, { enviados: 0 })

  const { data: suscripciones } = await supabase
    .from('push_suscripciones')
    .select('id, endpoint, p256dh, auth')
    .eq('user_id', evento.organizador_id)
  if (!suscripciones?.length) return responder(200, { enviados: 0 })

  const contenido = JSON.stringify({
    titulo: 'Nueva propuesta',
    cuerpo: `${dj?.nombre ?? 'Un DJ'} ha enviado una propuesta a ${evento.titulo}`,
    url: `/eventos/${evento.id}`
  })

  let enviados = 0
  for (const suscripcion of suscripciones) {
    try {
      await webpush.sendNotification(
        { endpoint: suscripcion.endpoint, keys: { p256dh: suscripcion.p256dh, auth: suscripcion.auth } },
        contenido
      )
      enviados++
    } catch (error) {
      // 404 y 410: el servicio push dice que la suscripción ya no existe
      if (error.statusCode === 404 || error.statusCode === 410) {
        await supabase.from('push_suscripciones').delete().eq('id', suscripcion.id)
      } else {
        console.error('Fallo al enviar el push', suscripcion.id, error.statusCode ?? error.message)
      }
    }
  }
  return responder(200, { enviados })
})
