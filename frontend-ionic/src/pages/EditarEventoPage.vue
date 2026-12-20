<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button aria-label="Volver" @click="salir">
            <ion-icon slot="icon-only" :icon="arrowBack" />
          </ion-button>
        </ion-buttons>
        <ion-title>Editar evento</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div v-if="!puedeEditar" class="centro">
        <ion-spinner name="crescent" />
      </div>
      <formulario-evento v-else ref="formulario" :evento="eventos.evento" :guardando="guardando" @guardar="guardar" />
    </ion-content>
  </ion-page>
</template>

<script setup>
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
  useIonRouter,
} from '@ionic/vue';
import { arrowBack } from 'ionicons/icons';
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import FormularioEvento from '@/components/FormularioEvento.vue';
import { useDescartarCambios } from '@/composables/useDescartarCambios.js';
import { useEventosStore } from '@/stores/eventos.js';
import { useSesionStore } from '@/stores/sesion.js';
import { mostrarError, mostrarExito } from '@/utils/avisos.js';
import { mensajeDeError } from '@/utils/errores.js';

const eventos = useEventosStore();
const sesion = useSesionStore();
const router = useIonRouter();
// El id se lee una vez al crear la pantalla (después useRoute podría dar la ruta de otra pantalla)
const id = useRoute().params.id;
const formulario = ref(null);
const guardando = ref(false);

const { permitirSalida, salir } = useDescartarCambios(() => formulario.value?.hayCambios ?? false, `/eventos/${id}`);

// El formulario solo se muestra con el evento cargado y si es del usuario
const puedeEditar = computed(
  () => eventos.evento?.id === id && !eventos.cargandoEvento && eventos.evento.organizador_id === sesion.usuario?.id,
);

onMounted(async () => {
  // Normalmente el detalle ya lo ha cargado; con la ruta escrita a mano, se carga aquí
  if (eventos.evento?.id !== id) await eventos.cargarEvento(id);
  // Si no existe o no es suyo no se abre el formulario: se lleva al detalle, que explica qué pasa
  if (!puedeEditar.value) router.navigate(`/eventos/${id}`, 'root', 'replace');
});

async function guardar(datos) {
  if (guardando.value) return;
  // Sin cambios no se llama al backend
  if (Object.keys(datos).length === 0) {
    permitirSalida();
    salir();
    return;
  }

  guardando.value = true;
  try {
    await eventos.modificarEvento(id, datos);
    mostrarExito('Evento actualizado');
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
  justify-content: center;
  padding: 48px 16px;
}
</style>
