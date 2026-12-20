<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet />
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="eventos" href="/eventos">
          <ion-icon :icon="calendarOutline" />
          <ion-label>Eventos</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="propuestas" href="/propuestas">
          <ion-icon :icon="musicalNotesOutline" />
          <ion-label>Propuestas</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>

<script setup>
import { IonIcon, IonLabel, IonPage, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/vue';
import { calendarOutline, musicalNotesOutline } from 'ionicons/icons';
</script>
