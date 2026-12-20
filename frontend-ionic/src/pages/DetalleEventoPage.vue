<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/eventos" text="" />
        </ion-buttons>
        <ion-title>Detalle del evento</ion-title>
        <ion-buttons v-if="esPropio" slot="end">
          <ion-button aria-label="Editar evento" @click="router.navigate(`/eventos/${id}/editar`, 'forward', 'push')">
            <ion-icon slot="icon-only" :icon="createOutline" />
          </ion-button>
          <ion-button aria-label="Eliminar evento" :disabled="eliminando" @click="eliminar">
            <ion-spinner v-if="eliminando" name="crescent" />
            <ion-icon v-else slot="icon-only" :icon="trashOutline" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <div v-if="eventos.errorEvento" class="centro">
        <p>{{ eventos.errorEvento }}</p>
        <ion-button v-if="eventos.errorEvento !== 'Evento no encontrado'" @click="eventos.cargarEvento(id)">
          Reintentar
        </ion-button>
      </div>

      <div v-else-if="!evento" class="centro">
        <ion-spinner name="crescent" />
      </div>

      <template v-else>
        <div class="cabecera">
          <h1>{{ evento.titulo }}</h1>
          <ion-badge :color="colorEstado(evento.estado)">{{ nombreEstado(evento.estado) }}</ion-badge>
        </div>
        <ion-list lines="full">
          <ion-item v-for="campo in campos" :key="campo.nombre">
            <ion-label class="ion-text-wrap">
              <p>{{ campo.nombre }}</p>
              <h2>{{ campo.valor }}</h2>
            </ion-label>
          </ion-item>
        </ion-list>
        <propuestas-evento v-if="esPropio || sesion.esDj" :evento="evento" />
      </template>
    </ion-content>
  </ion-page>
</template>

<script setup>
import {
  IonBackButton,
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
  onIonViewWillEnter,
  useIonRouter,
} from '@ionic/vue';
import { createOutline, trashOutline } from 'ionicons/icons';
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import PropuestasEvento from '@/components/PropuestasEvento.vue';
import { useEventosStore } from '@/stores/eventos.js';
import { usePropuestasStore } from '@/stores/propuestas.js';
import { useSesionStore } from '@/stores/sesion.js';
import { confirmar, mostrarError, mostrarExito } from '@/utils/avisos.js';
import { mensajeDeError } from '@/utils/errores.js';
import { colorEstado, formatearFecha, formatearPresupuesto, nombreEstado } from '@/utils/formato.js';

const eventos = useEventosStore();
const sesion = useSesionStore();
const propuestas = usePropuestasStore();
const router = useIonRouter();
// El id se lee una vez al crear la pantalla (después useRoute podría dar la ruta de otra pantalla)
const id = useRoute().params.id;
const eliminando = ref(false);

// Solo se muestra el evento del store si es el de esta pantalla
const evento = computed(() => (eventos.evento?.id === id ? eventos.evento : null));

// Los botones de editar y eliminar son solo para el organizador del evento (el backend lo vuelve a comprobar)
const esPropio = computed(() => evento.value !== null && evento.value.organizador_id === sesion.usuario?.id);

const SIN_INDICAR = 'Sin indicar';
const campos = computed(() => [
  { nombre: 'Fecha y hora', valor: formatearFecha(evento.value.fecha) },
  { nombre: 'Ciudad', valor: evento.value.ciudad },
  { nombre: 'Lugar', valor: evento.value.lugar ?? SIN_INDICAR },
  { nombre: 'Género', valor: evento.value.genero ?? SIN_INDICAR },
  { nombre: 'Presupuesto', valor: formatearPresupuesto(evento.value.presupuesto) },
  { nombre: 'Descripción', valor: evento.value.descripcion ?? SIN_INDICAR },
]);

// La pantalla se crea cada vez que se abre un evento. Al volver de editar sigue montada y el store
// ya tiene el evento modificado, así que no se vuelve a pedir.
// Si se envían o retiran propuestas desde el otro tab con esta pantalla abierta, al volver a mostrarse
// el contador de cambios habrá subido y se vuelve a cargar el evento con sus propuestas.
let cambiosVistos = propuestas.cambios;
onMounted(() => {
  cambiosVistos = propuestas.cambios;
  eventos.cargarEvento(id);
});
onIonViewWillEnter(() => {
  if (propuestas.cambios === cambiosVistos) return;
  cambiosVistos = propuestas.cambios;
  eventos.cargarEvento(id);
});

async function eliminar() {
  const confirmado = await confirmar({
    titulo: '¿Eliminar el evento?',
    mensaje: evento.value.titulo,
    cancelar: 'Cancelar',
    aceptar: 'Eliminar',
  });
  if (!confirmado) return;

  eliminando.value = true;
  try {
    await eventos.eliminarEvento(id);
  } catch (error) {
    mostrarError(mensajeDeError(error));
    eliminando.value = false;
    return;
  }
  mostrarExito('Evento eliminado');
  // Se vuelve al listado: el botón atrás no lleva al detalle de un evento que ya no existe
  if (router.canGoBack()) router.back();
  else router.navigate('/eventos', 'root', 'replace');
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
.cabecera {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  padding: 16px;
}
h1 {
  margin: 0;
  font-size: 1.4rem;
}
</style>
