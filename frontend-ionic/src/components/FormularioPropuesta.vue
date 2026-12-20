<template>
  <div class="formulario">
    <ion-select
      v-model="campos.eventoId"
      label="Evento *"
      label-placement="floating"
      fill="outline"
      interface="action-sheet"
      cancel-text="Cancelar"
      :class="{ 'ion-invalid ion-touched': errores.eventoId }"
      :error-text="errores.eventoId"
    >
      <ion-select-option v-for="evento in eventos" :key="evento.id" :value="evento.id">
        {{ evento.titulo }} · {{ formatearFecha(evento.fecha) }}
      </ion-select-option>
    </ion-select>

    <ion-input
      v-model="campos.precio"
      label="Precio (€) *"
      label-placement="floating"
      fill="outline"
      type="number"
      inputmode="decimal"
      min="0"
      step="0.01"
      enterkeyhint="next"
      :class="{ 'ion-invalid ion-touched': errores.precio }"
      :error-text="errores.precio"
      @keyup.enter="campoDuracion.$el.setFocus()"
    />

    <ion-input
      ref="campoDuracion"
      v-model="campos.duracion"
      label="Duración (minutos) *"
      label-placement="floating"
      fill="outline"
      type="number"
      inputmode="numeric"
      min="1"
      max="720"
      step="1"
      enterkeyhint="next"
      :class="{ 'ion-invalid ion-touched': errores.duracion_minutos }"
      :error-text="errores.duracion_minutos"
      @keyup.enter="campoDescripcion.$el.setFocus()"
    />

    <ion-textarea
      ref="campoDescripcion"
      v-model="campos.descripcion"
      label="Descripción"
      label-placement="floating"
      fill="outline"
      :auto-grow="true"
      :rows="3"
      :class="{ 'ion-invalid ion-touched': errores.descripcion }"
      :error-text="errores.descripcion"
    />

    <ion-button expand="block" :disabled="guardando" @click="guardar">
      <ion-spinner v-if="guardando" name="crescent" />
      <span v-else>Enviar propuesta</span>
    </ion-button>
  </div>
</template>

<script setup>
import { IonButton, IonInput, IonSelect, IonSelectOption, IonSpinner, IonTextarea } from '@ionic/vue';
import { ref } from 'vue';

import { useFormularioPropuesta } from '@/composables/useFormularioPropuesta.js';
import { formatearFecha } from '@/utils/formato.js';

/**
 * Formulario de enviar una propuesta. Valida antes de emitir "guardar" con { eventoId, datos };
 * la pantalla que lo usa llama al store. Los eventos del selector se los pasa la pantalla.
 */
defineProps({
  eventos: { type: Array, required: true },
  guardando: { type: Boolean, default: false },
});
const emit = defineEmits(['guardar']);

const { campos, errores, hayCambios, enviar } = useFormularioPropuesta();

const campoDuracion = ref(null);
const campoDescripcion = ref(null);

function guardar() {
  const resultado = enviar();
  if (resultado) emit('guardar', resultado);
}

// La pantalla lo necesita para preguntar antes de descartar los cambios
defineExpose({ hayCambios });
</script>

<style scoped>
.formulario {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 560px;
  margin: 0 auto;
}
</style>
