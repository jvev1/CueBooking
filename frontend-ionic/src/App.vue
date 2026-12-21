<template>
  <ion-app>
    <aviso-sin-conexion />
    <ion-router-outlet />
  </ion-app>
</template>

<script setup>
import { IonApp, IonRouterOutlet } from '@ionic/vue';

import AvisoSinConexion from '@/components/AvisoSinConexion.vue';
</script>

<style>
/* El router ocupa lo que deja el aviso de sin conexión. Por defecto Ionic lo coloca encima de todo (absolute), y taparía el aviso */
ion-app > ion-router-outlet {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
}

/* Con el aviso visible, él ya respeta la zona segura de arriba: las cabeceras no la repiten */
ion-app:has(.aviso-sin-conexion) > ion-router-outlet {
  --ion-safe-area-top: 0px;
}
</style>
