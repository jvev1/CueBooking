<template>
  <ion-item v-if="soportado" lines="full">
    <ion-toggle
      :checked="activo"
      :disabled="cambiando || bloqueado"
      @ion-change="cambiar"
    >
      Avisos de nuevas propuestas
      <p class="nota">Recibe una notificación cuando un DJ envíe una propuesta a tus eventos</p>
    </ion-toggle>
  </ion-item>
  <p v-if="soportado && bloqueado" class="bloqueado">{{ MENSAJE_BLOQUEADO }}</p>
</template>

<script setup>
import { IonItem, IonToggle } from '@ionic/vue';
import { onMounted } from 'vue';

import { MENSAJE_BLOQUEADO, usePush } from '@/composables/usePush.js';

// Interruptor para el organizador (la página lo muestra solo a él)
const { soportado, activo, bloqueado, cambiando, comprobar, activar, desactivar } = usePush();

onMounted(comprobar);

async function cambiar(evento) {
  const quiereActivar = evento.detail.checked;
  // El interruptor lo cambia el usuario, pero el estado real lo decide el resultado
  if (quiereActivar === activo.value) return;
  const correcto = quiereActivar ? await activar() : await desactivar();
  if (!correcto) evento.target.checked = activo.value;
}
</script>

<style scoped>
.nota {
  margin: 4px 0 0;
  font-size: 0.8rem;
  color: var(--ion-color-medium);
  white-space: normal;
}
.bloqueado {
  margin: 8px 16px;
  font-size: 0.85rem;
  color: var(--ion-color-danger);
}
</style>
