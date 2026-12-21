<template>
  <div v-if="!enLinea" class="aviso-sin-conexion" role="status">
    <ion-icon :icon="cloudOfflineOutline" aria-hidden="true" />
    <span>Sin conexión. Algunas acciones no estarán disponibles</span>
  </div>
</template>

<script setup>
import { IonIcon } from '@ionic/vue';
import { cloudOfflineOutline } from 'ionicons/icons';

import { useConexion } from '@/composables/useConexion.js';

const { enLinea } = useConexion();
</script>

<style scoped>
.aviso-sin-conexion {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  /* Respeta la zona segura de arriba (muesca) y ocupa su sitio: las pantallas quedan debajo */
  padding: calc(6px + env(safe-area-inset-top)) 12px 6px;
  background: var(--ion-color-warning);
  color: var(--ion-color-warning-contrast);
  font-size: 0.85rem;
  text-align: center;
}
</style>
