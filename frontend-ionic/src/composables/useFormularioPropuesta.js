import { computed, reactive, ref, watch } from 'vue';

import { validarFormularioPropuesta } from '@backend/services/validacion.js';

// Número de un campo de texto: vacío es null y lo que no es un número da NaN
function parsearNumero(texto) {
  const limpio = String(texto ?? '').trim().replace(',', '.');
  return limpio === '' ? null : Number(limpio);
}

/**
 * Estado y lógica del formulario de enviar una propuesta, sin nada de Ionic para poder probarlo solo.
 * enviar() devuelve null si hay errores (que quedan en `errores`) o { eventoId, datos } para el backend.
 */
export function useFormularioPropuesta() {
  const campos = reactive({ eventoId: '', precio: '', duracion: '', descripcion: '' });
  const errores = ref({});

  const hayCambios = computed(
    () => campos.eventoId !== '' || campos.precio.trim() !== '' || campos.duracion.trim() !== '' || campos.descripcion.trim() !== '',
  );

  function validar() {
    const encontrados = validarFormularioPropuesta({
      precio: parsearNumero(campos.precio),
      duracion_minutos: parsearNumero(campos.duracion),
      descripcion: campos.descripcion.trim(),
    });
    if (!campos.eventoId) encontrados.eventoId = 'Elige un evento';
    return encontrados;
  }

  // Los nombres de los campos del formulario y los del validador no son los mismos en la duración
  const CAMPO_ERROR = { eventoId: 'eventoId', precio: 'precio', duracion: 'duracion_minutos', descripcion: 'descripcion' };

  // Solo se vuelve a comprobar un campo que ya tiene un error mostrado, como en el resto de formularios
  function revalidar(campo) {
    const clave = CAMPO_ERROR[campo];
    if (!errores.value[clave]) return;
    const nuevos = validar();
    if (nuevos[clave]) errores.value = { ...errores.value, [clave]: nuevos[clave] };
    else {
      const resto = { ...errores.value };
      delete resto[clave];
      errores.value = resto;
    }
  }
  for (const campo of Object.keys(CAMPO_ERROR)) watch(() => campos[campo], () => revalidar(campo));

  function enviar() {
    errores.value = validar();
    if (Object.keys(errores.value).length > 0) return null;

    return {
      eventoId: campos.eventoId,
      datos: {
        precio: parsearNumero(campos.precio),
        duracion_minutos: parsearNumero(campos.duracion),
        descripcion: campos.descripcion.trim() || null,
      },
    };
  }

  return { campos, errores, hayCambios, enviar };
}
