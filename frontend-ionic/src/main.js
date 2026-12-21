import { Capacitor } from '@capacitor/core';
import { IonicVue } from '@ionic/vue';
import { createPinia } from 'pinia';
import { registerSW } from 'virtual:pwa-register';
import { createApp } from 'vue';

import App from './App.vue';
import router from './router';
import { useSesionStore } from './stores/sesion.js';
import { cargarSesionConLimite } from './utils/cargarSesion.js';
import { guardarErrorInicial } from './utils/errorInicial.js';

/* Core CSS required for Ionic components to work properly */
import '@ionic/vue/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/vue/css/normalize.css';
import '@ionic/vue/css/structure.css';
import '@ionic/vue/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/vue/css/padding.css';
import '@ionic/vue/css/float-elements.css';
import '@ionic/vue/css/text-alignment.css';
import '@ionic/vue/css/text-transformation.css';
import '@ionic/vue/css/flex-utils.css';
import '@ionic/vue/css/display.css';

/**
 * Ionic Dark Mode
 * -----------------------------------------------------
 * For more info, please see:
 * https://ionicframework.com/docs/theming/dark-mode
 */

/* @import '@ionic/vue/css/palettes/dark.always.css'; */
/* @import '@ionic/vue/css/palettes/dark.class.css'; */
import '@ionic/vue/css/palettes/dark.system.css';

/* Theme variables */
import './theme/variables.css';

const app = createApp(App).use(createPinia()).use(IonicVue);

// Se recupera la sesión antes de instalar el router: la guarda de la primera navegación
// necesita saber si hay sesión, y así no se ve el login un instante al abrir la app con sesión.
// Si falla (el perfil, o no hay conexión pasado el tiempo máximo), se queda sin sesión y el login muestra el error.
try {
  await cargarSesionConLimite(useSesionStore());
} catch (error) {
  guardarErrorInicial(error.message);
}

app.use(router);
await router.isReady();
app.mount('#app');

// El service worker es de la PWA. En la app nativa no se registra: la app ya está dentro del dispositivo
// y guardaría en la caché versiones antiguas de los archivos.
if (!Capacitor.isNativePlatform()) {
  registerSW({ immediate: true });
}
