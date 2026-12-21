<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ sesion.esDj ? 'Mis propuestas' : 'Propuestas recibidas' }}</ion-title>
        <ion-buttons slot="end">
          <ion-button aria-label="Cerrar sesión" @click="cerrarSesion">
            <ion-icon slot="icon-only" :icon="logOutOutline" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-refresher slot="fixed" @ion-refresh="actualizar">
        <ion-refresher-content />
      </ion-refresher>

      <!-- Solo el organizador recibe avisos de propuestas. Se ve también si todavía no tiene ninguna -->
      <avisos-push v-if="sesion.esOrganizador" />

      <div v-if="store.cargando" class="centro">
        <ion-spinner name="crescent" />
      </div>

      <div v-else-if="store.error" class="centro">
        <p>{{ store.error }}</p>
        <ion-button @click="store.cargar()">Reintentar</ion-button>
      </div>

      <p v-else-if="store.cargado && store.propuestas.length === 0" class="centro">
        {{ sesion.esDj ? 'Todavía no has enviado ninguna propuesta' : 'Todavía no has recibido ninguna propuesta' }}
      </p>

      <template v-else>
        <ion-list>
          <item-propuesta
            v-for="propuesta in store.propuestas"
            :key="propuesta.id"
            :propuesta="propuesta"
            :nombre-dj="sesion.esOrganizador ? (store.nombresDj[propuesta.dj_id] ?? '') : ''"
            :retirable="sesion.esDj"
            :retirando="retirando === propuesta.id"
            @retirar="retirar"
          />
        </ion-list>
        <!-- Para que el botón flotante no tape la última propuesta -->
        <div v-if="sesion.esDj" class="hueco" />
      </template>

      <ion-fab v-if="sesion.esDj" slot="fixed" vertical="bottom" horizontal="end">
        <ion-fab-button aria-label="Nueva propuesta" router-link="/propuestas/nueva">
          <ion-icon :icon="add" />
        </ion-fab-button>
      </ion-fab>
    </ion-content>
  </ion-page>
</template>

<script setup>
import {
  IonButton,
  IonButtons,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTitle,
  IonToolbar,
  onIonViewWillEnter,
} from '@ionic/vue';
import { add, logOutOutline } from 'ionicons/icons';
import { onMounted, ref, watch } from 'vue';

import AvisosPush from '@/components/AvisosPush.vue';
import ItemPropuesta from '@/components/ItemPropuesta.vue';
import { useCerrarSesion } from '@/composables/useCerrarSesion.js';
import { usePropuestasStore } from '@/stores/propuestas.js';
import { useSesionStore } from '@/stores/sesion.js';
import { confirmar, mostrarError, mostrarExito } from '@/utils/avisos.js';
import { mensajeDeError } from '@/utils/errores.js';

const sesion = useSesionStore();
const store = usePropuestasStore();
const cerrarSesion = useCerrarSesion();
const retirando = ref(null);

// Cada tab mantiene su pila, así que la pantalla no se vuelve a montar al volver de otra:
// se carga al entrar en la app (también al iniciar sesión otra vez) y, al volver, solo si hay cambios.
onMounted(() => store.cargar());
onIonViewWillEnter(() => {
  if (store.desactualizado) store.cargar();
});

// El organizador ve el nombre del DJ de cada propuesta
watch(
  () => store.propuestas.map((propuesta) => propuesta.dj_id),
  (ids) => {
    if (sesion.esOrganizador) store.cargarNombresDj(ids);
  },
);

async function actualizar(evento) {
  const correcto = await store.actualizar();
  evento.target.complete();
  if (!correcto) mostrarError('No se ha podido actualizar el listado');
}

async function retirar(propuesta) {
  const confirmado = await confirmar({
    titulo: '¿Retirar la propuesta?',
    mensaje: propuesta.evento?.titulo ?? '',
    cancelar: 'Cancelar',
    aceptar: 'Retirar',
  });
  if (!confirmado) return;

  retirando.value = propuesta.id;
  try {
    await store.retirarPropuesta(propuesta.id);
    mostrarExito('Propuesta retirada');
  } catch (error) {
    mostrarError(mensajeDeError(error));
  } finally {
    retirando.value = null;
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
.hueco {
  height: 72px;
}
</style>
