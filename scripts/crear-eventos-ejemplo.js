// Crea 25 eventos de ejemplo con el organizador de prueba, para probar el listado paginado del frontend.
// Uso (desde la raíz del repositorio, con el .env configurado y los usuarios de prueba creados):
//   node --env-file=.env scripts/crear-eventos-ejemplo.js
// Si ya existen eventos "Evento de ejemplo N", solo se crean los que faltan.
import { login, logout } from '../src/services/auth.js'
import { buscarEventos, crearEvento, modificarEvento } from '../src/services/eventos.js'

const TOTAL = 25
const CIUDADES = ['Alicante', 'Valencia', 'Madrid', 'Barcelona', 'Sevilla']
// Cada quinto evento no tiene género, para probar el listado con y sin él
const GENEROS = ['techno', 'house', 'reggaeton', 'pop', null]

const titulo = (numero) => `Evento de ejemplo ${numero}`

await login('cuebooking.organizador.prueba@gmail.com', 'prueba123')

try {
  const { datos } = await buscarEventos({ tamano: 50 })
  const existentes = new Set(datos.map((evento) => evento.titulo))

  let creados = 0
  for (let numero = 1; numero <= TOTAL; numero++) {
    if (existentes.has(titulo(numero))) continue

    const evento = await crearEvento({
      titulo: titulo(numero),
      // Un evento por día a partir del 1 de marzo de 2027, a las 21:00
      fecha: new Date(2027, 2, numero, 21, 0).toISOString(),
      ciudad: CIUDADES[numero % CIUDADES.length],
      ...(GENEROS[numero % GENEROS.length] ? { genero: GENEROS[numero % GENEROS.length] } : {})
    })
    // Al crearlo siempre está abierto: se cierran unos cuantos y se completan otros
    if (numero % 6 === 0) await modificarEvento(evento.id, { estado: 'cerrado' })
    if (numero % 10 === 0) await modificarEvento(evento.id, { estado: 'completado' })
    creados++
  }
  console.log(`Eventos de ejemplo creados: ${creados}. Ya existían: ${TOTAL - creados}.`)
} catch (error) {
  console.error(`No se han podido crear los eventos de ejemplo: ${error.message}`)
  process.exitCode = 1
} finally {
  await logout()
}
