import { onBeforeUnmount, onMounted, ref } from 'vue';

// Indica si el navegador tiene conexión. Se actualiza con los eventos online y offline.
export function useConexion() {
  const enLinea = ref(navigator.onLine);

  const alConectar = () => {
    enLinea.value = true;
  };
  const alDesconectar = () => {
    enLinea.value = false;
  };

  onMounted(() => {
    // Por si ha cambiado entre que se creó el componente y se montó
    enLinea.value = navigator.onLine;
    window.addEventListener('online', alConectar);
    window.addEventListener('offline', alDesconectar);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('online', alConectar);
    window.removeEventListener('offline', alDesconectar);
  });

  return { enLinea };
}
