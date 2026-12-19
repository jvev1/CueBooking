<template>
  <ion-page>
    <ion-content class="ion-padding">
      <div class="login">
        <h1>CueBooking</h1>
        <p>Inicia sesión para continuar</p>

        <ion-input
          ref="campoEmail"
          v-model="email"
          label="Email"
          label-placement="floating"
          fill="outline"
          type="email"
          inputmode="email"
          autocomplete="email"
          autocapitalize="off"
          :spellcheck="false"
          enterkeyhint="next"
          :class="{ 'ion-invalid ion-touched': errores.email }"
          :error-text="errores.email"
          @keyup.enter="campoPassword.$el.setFocus()"
        />

        <ion-input
          ref="campoPassword"
          v-model="password"
          label="Contraseña"
          label-placement="floating"
          fill="outline"
          type="password"
          autocomplete="current-password"
          enterkeyhint="go"
          :class="{ 'ion-invalid ion-touched': errores.password }"
          :error-text="errores.password"
          @keyup.enter="iniciarSesion"
        >
          <ion-input-password-toggle slot="end" />
        </ion-input>

        <ion-button expand="block" :disabled="enviando" @click="iniciarSesion">
          <ion-spinner v-if="enviando" name="crescent" />
          <span v-else>Iniciar sesión</span>
        </ion-button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { IonButton, IonContent, IonInput, IonInputPasswordToggle, IonPage, IonSpinner, useIonRouter } from '@ionic/vue';
import { onMounted, ref } from 'vue';

import { useFormularioLogin } from '@/composables/useFormularioLogin.js';
import { mostrarError } from '@/utils/avisos.js';
import { tomarErrorInicial } from '@/utils/errorInicial.js';

const router = useIonRouter();
const { email, password, errores, enviando, enviar } = useFormularioLogin();

const campoEmail = ref(null);
const campoPassword = ref(null);

async function iniciarSesion() {
  const resultado = await enviar();
  if (resultado.ok) {
    // Se reemplaza el login en la pila: el botón atrás no vuelve a él
    router.navigate('/eventos', 'root', 'replace');
  } else if (resultado.mensaje) {
    mostrarError(resultado.mensaje);
  }
}

// Si al abrir la app falló la recuperación de la sesión, se avisa aquí
onMounted(() => {
  const error = tomarErrorInicial();
  if (error) mostrarError(error);
});
</script>

<style scoped>
.login {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 420px;
  margin: 0 auto;
  padding-top: 15vh;
}
h1 {
  margin: 0;
  text-align: center;
}
p {
  margin: 0;
  text-align: center;
  color: var(--ion-color-medium);
}
</style>
