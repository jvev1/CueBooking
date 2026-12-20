<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button aria-label="Volver" @click="salir">
            <ion-icon slot="icon-only" :icon="arrowBack" />
          </ion-button>
        </ion-buttons>
        <ion-title>Nuevo evento</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <formulario-evento ref="formulario" :guardando="guardando" @guardar="guardar" />
    </ion-content>
  </ion-page>
</template>

<script setup>
import { IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonPage, IonTitle, IonToolbar, useIonRouter } from '@ionic/vue';
import { arrowBack } from 'ionicons/icons';
import { ref } from 'vue';

import FormularioEvento from '@/components/FormularioEvento.vue';
import { useDescartarCambios } from '@/composables/useDescartarCambios.js';
import { useEventosStore } from '@/stores/eventos.js';
import { mensajeDeError } from '@/utils/errores.js';
import { mostrarError, mostrarExito } from '@/utils/avisos.js';

const eventos = useEventosStore();
const router = useIonRouter();
const formulario = ref(null);
const guardando = ref(false);

const { permitirSalida, salir } = useDescartarCambios(() => formulario.value?.hayCambios ?? false, '/eventos');

async function guardar(datos) {
  if (guardando.value) return;
  guardando.value = true;
  try {
    const creado = await eventos.crearEvento(datos);
    mostrarExito('Evento creado');
    permitirSalida();
    // Se reemplaza el formulario por el detalle: el botón atrás lleva al listado, no al formulario
    router.navigate(`/eventos/${creado.id}`, 'forward', 'replace');
  } catch (error) {
    mostrarError(mensajeDeError(error));
  } finally {
    guardando.value = false;
  }
}
</script>
