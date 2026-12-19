import { ref, watch } from 'vue';

import { useSesionStore } from '@/stores/sesion.js';
import { validarLogin } from '@backend/services/validacion.js';

// Mensaje que lanza auth.js cuando no llega respuesta del servidor
export const ERROR_CONEXION = 'No se ha podido conectar con el servidor';

/**
 * Estado y lógica del formulario de login, sin nada de Ionic para poder probarlo solo.
 * enviar() devuelve { ok: true } o { ok: false, mensaje } y la página decide qué mostrar y a dónde ir.
 */
export function useFormularioLogin() {
  const sesion = useSesionStore();

  const email = ref('');
  const password = ref('');
  const errores = ref({});
  const enviando = ref(false);

  /**
   * Solo vuelve a comprobar un campo que ya tiene un error mostrado: antes del primer envío
   * no se muestra nada, y después el error desaparece en cuanto el valor es válido.
   */
  function revalidar(campo) {
    if (!errores.value[campo]) return;
    const nuevos = validarLogin({ email: email.value, password: password.value });
    if (nuevos[campo]) errores.value = { ...errores.value, [campo]: nuevos[campo] };
    else {
      const resto = { ...errores.value };
      delete resto[campo];
      errores.value = resto;
    }
  }
  watch(email, () => revalidar('email'));
  watch(password, () => revalidar('password'));

  async function enviar() {
    if (enviando.value) return { ok: false, mensaje: '' };

    errores.value = validarLogin({ email: email.value, password: password.value });
    if (Object.keys(errores.value).length > 0) return { ok: false, mensaje: '' };

    enviando.value = true;
    try {
      await sesion.login(email.value.trim(), password.value);
      return { ok: true };
    } catch (error) {
      // El email se mantiene. La contraseña se borra salvo si el fallo es de conexión,
      // para poder reintentar sin volver a escribirla.
      if (error.message !== ERROR_CONEXION) password.value = '';
      return { ok: false, mensaje: error.message };
    } finally {
      enviando.value = false;
    }
  }

  return { email, password, errores, enviando, enviar };
}
