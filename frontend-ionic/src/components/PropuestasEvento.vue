<template>
  <section>
    <h2>Propuestas</h2>
    <p v-if="propuestas.length === 0" class="vacio">Todavía no hay propuestas</p>
    <ion-list v-else lines="full">
      <item-propuesta
        v-for="propuesta in propuestas"
        :key="propuesta.id"
        :propuesta="propuesta"
        :nombre-dj="sesion.esOrganizador ? (store.nombresDj[propuesta.dj_id] ?? '') : ''"
      />
    </ion-list>
  </section>
</template>

<script setup>
import { IonList } from '@ionic/vue';
import { computed, watch } from 'vue';

import ItemPropuesta from '@/components/ItemPropuesta.vue';
import { usePropuestasStore } from '@/stores/propuestas.js';
import { useSesionStore } from '@/stores/sesion.js';

/**
 * Sección "Propuestas" del detalle de un evento. Las que llegan en evento.propuestas ya vienen
 * filtradas por RLS (el organizador del evento todas, un DJ solo la suya).
 * El detalle solo la muestra al organizador del evento y a los DJ.
 */
const props = defineProps({
  evento: { type: Object, required: true },
});

const sesion = useSesionStore();
const store = usePropuestasStore();

const propuestas = computed(() => props.evento.propuestas ?? []);

watch(
  () => propuestas.value.map((propuesta) => propuesta.dj_id),
  (ids) => {
    if (sesion.esOrganizador) store.cargarNombresDj(ids);
  },
  { immediate: true },
);
</script>

<style scoped>
h2 {
  margin: 0;
  padding: 16px 16px 8px;
  font-size: 1.1rem;
}
.vacio {
  margin: 0;
  padding: 0 16px 16px;
  color: var(--ion-color-medium);
}
</style>
