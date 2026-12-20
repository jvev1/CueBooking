import { computed, reactive, ref, watch } from 'vue';

import { fechaParaFormulario } from '@/utils/formato.js';
import { validarFormularioEvento } from '@backend/services/validacion.js';

const CAMPOS_VALIDADOS = ['titulo', 'fecha', 'ciudad', 'presupuesto'];

// Presupuesto del campo de texto: vacío es "sin presupuesto" y lo que no es un número da NaN
function parsearPresupuesto(texto) {
  const limpio = String(texto ?? '').trim().replace(',', '.');
  return limpio === '' ? null : Number(limpio);
}

// Campos del formulario a partir de un evento (o vacíos al crear)
function camposDesde(evento) {
  return {
    titulo: evento?.titulo ?? '',
    descripcion: evento?.descripcion ?? '',
    fecha: evento?.fecha ? fechaParaFormulario(evento.fecha) : '',
    ciudad: evento?.ciudad ?? '',
    lugar: evento?.lugar ?? '',
    genero: evento?.genero ?? '',
    presupuesto: evento?.presupuesto === null || evento?.presupuesto === undefined ? '' : String(evento.presupuesto),
    estado: evento?.estado ?? 'abierto',
  };
}

// Los campos como los entiende el backend, salvo la fecha, que sigue como texto local para poder comparar
function normalizar(campos, conEstado) {
  const datos = {
    titulo: campos.titulo.trim(),
    descripcion: campos.descripcion.trim() || null,
    fecha: campos.fecha || null,
    ciudad: campos.ciudad.trim(),
    lugar: campos.lugar.trim() || null,
    genero: campos.genero || null,
    presupuesto: parsearPresupuesto(campos.presupuesto),
  };
  if (conEstado) datos.estado = campos.estado;
  return datos;
}

/**
 * Estado y lógica del formulario de crear y editar un evento, sin nada de Ionic para poder probarlo solo.
 * Con un evento inicial es una edición (con estado) y sin él, un evento nuevo.
 * enviar() devuelve null si hay errores (que quedan en `errores`) o los datos para el backend:
 * al crear, todos los campos y al editar, solo los que han cambiado.
 */
export function useFormularioEvento(evento = null) {
  const editando = evento !== null;
  const iniciales = normalizar(camposDesde(evento), editando);

  const campos = reactive(camposDesde(evento));
  const errores = ref({});

  const hayCambios = computed(() => {
    const actuales = normalizar(campos, editando);
    return Object.keys(iniciales).some((campo) => !Object.is(actuales[campo], iniciales[campo]));
  });

  function validar() {
    const actuales = normalizar(campos, editando);
    return validarFormularioEvento(
      { titulo: actuales.titulo, fecha: actuales.fecha, ciudad: actuales.ciudad, presupuesto: actuales.presupuesto },
      // Al editar, si la fecha no ha cambiado no se exige que sea futura
      { exigirFechaFutura: !(editando && actuales.fecha === iniciales.fecha) },
    );
  }

  // Solo se vuelve a comprobar un campo que ya tiene un error mostrado, como en el login
  function revalidar(campo) {
    if (!errores.value[campo]) return;
    const nuevos = validar();
    if (nuevos[campo]) errores.value = { ...errores.value, [campo]: nuevos[campo] };
    else {
      const resto = { ...errores.value };
      delete resto[campo];
      errores.value = resto;
    }
  }
  for (const campo of CAMPOS_VALIDADOS) watch(() => campos[campo], () => revalidar(campo));

  function enviar() {
    errores.value = validar();
    if (Object.keys(errores.value).length > 0) return null;

    const actuales = normalizar(campos, editando);
    // La fecha se envía en ISO (UTC), a partir de la hora local elegida
    const completos = { ...actuales, fecha: new Date(actuales.fecha).toISOString() };
    if (!editando) return completos;

    const inicialesIso = { ...iniciales, fecha: iniciales.fecha ? new Date(iniciales.fecha).toISOString() : null };
    const cambiados = {};
    for (const campo of Object.keys(completos)) {
      if (!Object.is(completos[campo], inicialesIso[campo])) cambiados[campo] = completos[campo];
    }
    return cambiados;
  }

  return { campos, errores, editando, hayCambios, enviar };
}
