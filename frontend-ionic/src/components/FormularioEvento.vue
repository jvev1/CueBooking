<template>
  <div class="formulario">
    <ion-input
      v-model="campos.titulo"
      label="Título *"
      label-placement="floating"
      fill="outline"
      type="text"
      enterkeyhint="next"
      :class="{ 'ion-invalid ion-touched': errores.titulo }"
      :error-text="errores.titulo"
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
    />

    <!-- Solo lectura: al tocarlo se abre el selector de fecha y hora, sin teclado -->
    <ion-input
      id="campo-fecha"
      label="Fecha y hora *"
      label-placement="floating"
      fill="outline"
      readonly
      placeholder="dd/mm/aaaa hh:mm"
      :value="campos.fecha ? formatearFecha(campos.fecha) : ''"
      :class="{ 'ion-invalid ion-touched': errores.fecha }"
      :error-text="errores.fecha"
    />
    <ion-modal trigger="campo-fecha" :keep-contents-mounted="true">
      <ion-datetime
        presentation="date-time"
        locale="es-ES"
        hour-cycle="h23"
        cancel-text="Cancelar"
        done-text="Hecho"
        :show-default-buttons="true"
        :value="campos.fecha || undefined"
        :min="minimoFecha"
        @ion-change="campos.fecha = $event.detail.value"
      />
    </ion-modal>

    <ion-input
      v-model="campos.ciudad"
      label="Ciudad *"
      label-placement="floating"
      fill="outline"
      type="text"
      enterkeyhint="next"
      :class="{ 'ion-invalid ion-touched': errores.ciudad }"
      :error-text="errores.ciudad"
      @keyup.enter="campoLugar.$el.setFocus()"
    >
      <ion-button
        slot="end"
        fill="clear"
        aria-label="Usar mi ubicación"
        :disabled="buscando"
        @click="rellenarCiudad"
      >
        <ion-spinner v-if="buscando" name="crescent" />
        <ion-icon v-else slot="icon-only" :icon="locateOutline" />
      </ion-button>
    </ion-input>

    <ion-input
      ref="campoLugar"
      v-model="campos.lugar"
      label="Lugar"
      label-placement="floating"
      fill="outline"
      type="text"
      enterkeyhint="next"
      @keyup.enter="campoPresupuesto.$el.setFocus()"
    />

    <ion-select
      v-model="campos.genero"
      label="Género"
      label-placement="floating"
      fill="outline"
      interface="action-sheet"
      cancel-text="Cancelar"
    >
      <ion-select-option value="">Sin género</ion-select-option>
      <ion-select-option v-for="genero in GENEROS" :key="genero" :value="genero">
        {{ genero.charAt(0).toUpperCase() + genero.slice(1) }}
      </ion-select-option>
    </ion-select>

    <ion-input
      ref="campoPresupuesto"
      v-model="campos.presupuesto"
      label="Presupuesto (€)"
      label-placement="floating"
      fill="outline"
      type="number"
      inputmode="decimal"
      min="0"
      step="0.01"
      enterkeyhint="done"
      :class="{ 'ion-invalid ion-touched': errores.presupuesto }"
      :error-text="errores.presupuesto"
      @keyup.enter="campoPresupuesto.$el.getInputElement().then((campo) => campo.blur())"
    />

    <ion-select
      v-if="editando"
      v-model="campos.estado"
      label="Estado"
      label-placement="floating"
      fill="outline"
      interface="action-sheet"
      cancel-text="Cancelar"
    >
      <ion-select-option v-for="estado in ESTADOS_EVENTO" :key="estado" :value="estado">
        {{ nombreEstado(estado) }}
      </ion-select-option>
    </ion-select>

    <ion-button expand="block" :disabled="guardando" @click="guardar">
      <ion-spinner v-if="guardando" name="crescent" />
      <span v-else>Guardar</span>
    </ion-button>
  </div>
</template>

<script setup>
import {
  IonButton,
  IonDatetime,
  IonIcon,
  IonInput,
  IonModal,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTextarea,
} from '@ionic/vue';
import { locateOutline } from 'ionicons/icons';
import { ref } from 'vue';

import { useFormularioEvento } from '@/composables/useFormularioEvento.js';
import { useUbicacion } from '@/composables/useUbicacion.js';
import { fechaParaFormulario, formatearFecha, nombreEstado } from '@/utils/formato.js';
import { ESTADOS_EVENTO, GENEROS } from '@backend/services/validacion.js';

/**
 * Formulario común a crear y editar eventos. Con la propiedad `evento` es una edición.
 * Valida antes de emitir "guardar" con los datos; la pantalla que lo usa llama al store.
 */
const props = defineProps({
  evento: { type: Object, default: null },
  guardando: { type: Boolean, default: false },
});
const emit = defineEmits(['guardar']);

const { campos, errores, editando, hayCambios, enviar } = useFormularioEvento(props.evento);

const { buscando, usarMiUbicacion } = useUbicacion();

const campoDescripcion = ref(null);
const campoLugar = ref(null);
const campoPresupuesto = ref(null);

// Al crear no se puede elegir una fecha pasada; al editar sí, para no tocar la de un evento que ya ha pasado
const minimoFecha = editando ? undefined : fechaParaFormulario(new Date());

// Si se obtiene la ciudad, sustituye lo escrito; el campo está enlazado, así que cuenta como cambio
async function rellenarCiudad() {
  const ciudad = await usarMiUbicacion();
  if (ciudad) campos.ciudad = ciudad;
}

function guardar() {
  const datos = enviar();
  if (datos) emit('guardar', datos);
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
