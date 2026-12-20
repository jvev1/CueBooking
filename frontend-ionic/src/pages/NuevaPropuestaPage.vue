<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button aria-label="Volver" @click="salir">
            <ion-icon slot="icon-only" :icon="arrowBack" />
          </ion-button>
        </ion-buttons>
        <ion-title>Nueva propuesta</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div v-if="cargandoEventos" class="centro">
        <ion-spinner name="crescent" />
      </div>

      <div v-else-if="errorEventos" class="centro">
        <p>{{ errorEventos }}</p>
        <ion-button @click="cargarEventos">Reintentar</ion-button>
      </div>

      <p v-else-if="eventos.length === 0" class="centro">No hay eventos abiertos a los que enviar una propuesta</p>

      <formulario-propuesta v-else ref="formulario" :eventos="eventos" :guardando="guardando" @guardar="guardar" />
    </ion-content>
  </ion-page>
</template>

<script setup>
import { IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonPage, IonSpinner, IonTitle, IonToolbar } from '@ionic/vue';
import { arrowBack } from 'ionicons/icons';
import { onMounted, ref } from 'vue';

import FormularioPropuesta from '@/components/FormularioPropuesta.vue';
import { useDescartarCambios } from '@/composables/useDescartarCambios.js';
import { usePropuestasStore } from '@/stores/propuestas.js';
import { mostrarError, mostrarExito } from '@/utils/avisos.js';
import { mensajeDeError } from '@/utils/errores.js';

const store = usePropuestasStore();
const formulario = ref(null);
const guardando = ref(false);
const eventos = ref([]);
const cargandoEventos = ref(true);
const errorEventos = ref('');

const { permitirSalida, salir } = useDescartarCambios(() => formulario.value?.hayCambios ?? false, '/propuestas');

async function cargarEventos() {
  cargandoEventos.value = true;
  errorEventos.value = '';
  try {
    eventos.value = await store.cargarEventosDisponibles();
  } catch (error) {
    // El mensaje del store dice si lo que ha fallado son los eventos o las propuestas del DJ
    errorEventos.value = error.message;
  } finally {
    cargandoEventos.value = false;
  }
}
onMounted(cargarEventos);

async function guardar({ eventoId, datos }) {
  if (guardando.value) return;
  guardando.value = true;
  try {
    await store.enviarPropuesta(eventoId, datos);
    mostrarExito('Propuesta enviada');
    permitirSalida();
    salir();
  } catch (error) {
    mostrarError(mensajeDeError(error));
  } finally {
    guardando.value = false;
  }
}
</script>

<style scoped>
.centro {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 48px 16px;
  text-align: center;
}
</style>
