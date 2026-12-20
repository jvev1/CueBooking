<template>
  <ion-item lines="full">
    <ion-label class="ion-text-wrap">
      <!-- Las propuestas del detalle de un evento no traen los datos del evento -->
      <template v-if="propuesta.evento">
        <h2>{{ propuesta.evento.titulo }}</h2>
        <p>{{ formatearFecha(propuesta.evento.fecha) }} · {{ propuesta.evento.ciudad }}</p>
      </template>
      <p v-if="nombreDj">DJ: {{ nombreDj }}</p>
      <p>{{ formatearPresupuesto(propuesta.precio) }} · {{ formatearDuracion(propuesta.duracion_minutos) }}</p>
      <p v-if="propuesta.descripcion">{{ propuesta.descripcion }}</p>
    </ion-label>
    <ion-badge slot="end" color="medium">{{ estado }}</ion-badge>
    <ion-button
      v-if="retirable"
      slot="end"
      fill="clear"
      color="danger"
      aria-label="Retirar propuesta"
      :disabled="retirando"
      @click="emit('retirar', propuesta)"
    >
      <ion-spinner v-if="retirando" name="crescent" />
      <ion-icon v-else slot="icon-only" :icon="trashOutline" />
    </ion-button>
  </ion-item>
</template>

<script setup>
import { IonBadge, IonButton, IonIcon, IonItem, IonLabel, IonSpinner } from '@ionic/vue';
import { trashOutline } from 'ionicons/icons';
import { computed } from 'vue';

import { formatearDuracion, formatearFecha, formatearPresupuesto } from '@/utils/formato.js';

const props = defineProps({
  propuesta: { type: Object, required: true },
  // Nombre del DJ, solo para el organizador
  nombreDj: { type: String, default: '' },
  // Botón de retirar, solo para el DJ en sus propuestas
  retirable: { type: Boolean, default: false },
  retirando: { type: Boolean, default: false },
});
const emit = defineEmits(['retirar']);

const estado = computed(() => props.propuesta.estado.charAt(0).toUpperCase() + props.propuesta.estado.slice(1));
</script>
