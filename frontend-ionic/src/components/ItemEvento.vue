<template>
  <!-- Todo el elemento es un enlace al detalle del evento -->
  <ion-item :router-link="`/eventos/${evento.id}`" detail>
    <ion-label>
      <h2>{{ evento.titulo }}</h2>
      <p>{{ formatearFecha(evento.fecha) }}</p>
      <p>{{ evento.ciudad }}<span v-if="evento.genero"> · {{ evento.genero }}</span></p>
    </ion-label>
    <ion-badge slot="end" :color="colorEstado(evento.estado)">{{ nombreEstado(evento.estado) }}</ion-badge>
  </ion-item>
</template>

<script setup>
import { IonBadge, IonItem, IonLabel } from '@ionic/vue';

import { colorEstado, formatearFecha, nombreEstado } from '@/utils/formato.js';

defineProps({
  evento: { type: Object, required: true },
});
</script>
