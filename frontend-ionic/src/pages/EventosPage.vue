<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Eventos</ion-title>
        <ion-buttons slot="end">
          <ion-button aria-label="Cerrar sesión" @click="cerrarSesion">
            <ion-icon slot="icon-only" :icon="logOutOutline" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <p v-if="sesion.perfil">{{ sesion.perfil.nombre }} · {{ sesion.rolTexto }}</p>
      <p>Aquí irá el listado de eventos</p>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonPage, IonTitle, IonToolbar, useIonRouter } from '@ionic/vue';
import { logOutOutline } from 'ionicons/icons';

import { useSesionStore } from '@/stores/sesion.js';
import { mostrarError } from '@/utils/avisos.js';

const sesion = useSesionStore();
const router = useIonRouter();

async function cerrarSesion() {
  try {
    await sesion.logout();
  } catch {
    // Si falla el cierre, la sesión se mantiene y se sigue en el listado.
    // Se usa un mensaje fijo porque el del navegador ("Failed to fetch") está en inglés.
    mostrarError('No se ha podido cerrar la sesión');
    return;
  }
  // Se reemplaza la pila: el botón atrás no vuelve al listado
  router.navigate('/login', 'root', 'replace');
}
</script>
