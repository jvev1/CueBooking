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

    <ion-content ref="contenido">
      <ion-refresher slot="fixed" @ion-refresh="actualizar">
        <ion-refresher-content />
      </ion-refresher>

      <p v-if="sesion.perfil" class="usuario">{{ sesion.perfil.nombre }} · {{ sesion.rolTexto }}</p>

      <div v-if="eventos.cargando" class="centro">
        <ion-spinner name="crescent" />
      </div>

      <div v-else-if="eventos.error" class="centro">
        <p>{{ eventos.error }}</p>
        <ion-button @click="eventos.cargarPrimera()">Reintentar</ion-button>
      </div>

      <p v-else-if="eventos.cargado && eventos.eventos.length === 0" class="centro">Todavía no hay eventos publicados</p>

      <template v-else>
        <ion-list>
          <item-evento v-for="evento in eventos.eventos" :key="evento.id" :evento="evento" />
        </ion-list>

        <!-- Con v-if y no con disabled: si se desactiva mientras carga, Ionic no vuelve a lanzar el evento al reactivarlo -->
        <ion-infinite-scroll v-if="eventos.hayMas && !eventos.errorMas" threshold="100px" @ion-infinite="cargarMas">
          <ion-infinite-scroll-content loading-spinner="crescent" />
        </ion-infinite-scroll>

        <div v-if="eventos.errorMas" class="final">
          <p>No se han podido cargar más eventos</p>
          <ion-button size="small" @click="eventos.cargarMas()">Reintentar</ion-button>
        </div>
        <p v-else-if="eventos.eventos.length > 0 && !eventos.hayMas" class="final">No hay más eventos</p>
        <!-- Para que el botón flotante no tape el final de la lista -->
        <div v-if="sesion.esOrganizador" class="hueco" />
      </template>

      <ion-fab v-if="sesion.esOrganizador" slot="fixed" vertical="bottom" horizontal="end">
        <ion-fab-button aria-label="Nuevo evento" router-link="/eventos/nuevo">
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
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTitle,
  IonToolbar,
  onIonViewDidEnter,
  onIonViewWillEnter,
  useIonRouter,
} from '@ionic/vue';
import { add, logOutOutline } from 'ionicons/icons';
import { nextTick, onMounted, ref, watch } from 'vue';

import ItemEvento from '@/components/ItemEvento.vue';
import { useEventosStore } from '@/stores/eventos.js';
import { useSesionStore } from '@/stores/sesion.js';
import { mostrarError } from '@/utils/avisos.js';

const sesion = useSesionStore();
const eventos = useEventosStore();
const router = useIonRouter();
const contenido = ref(null);

// El listado se queda en la pila al ir al detalle, así que no se vuelve a montar al volver:
// solo se carga al entrar en la pantalla (también al iniciar sesión otra vez).
onMounted(() => eventos.cargarPrimera());

// Al volver de crear, editar o eliminar un evento, el listado que había en la pila está desactualizado:
// se carga otra vez desde la primera página. Si no ha habido cambios, se queda como estaba.
onIonViewWillEnter(() => {
  if (!eventos.listadoDesactualizado) return;
  eventos.cargarPrimera();
  contenido.value?.$el.scrollToTop(0);
});

async function cargarMas(evento) {
  await eventos.cargarMas();
  evento.target.complete();
}

async function actualizar(evento) {
  const correcto = await eventos.actualizar();
  evento.target.complete();
  if (!correcto) mostrarError('No se ha podido actualizar el listado');
}

// El scroll infinito solo salta al desplazarse. Si los eventos cargados no llenan la pantalla
// (por ejemplo, en un móvil alto) no habría scroll y no se cargarían más, así que se piden hasta llenarla.
async function llenarPantalla() {
  await nextTick();
  const zona = await contenido.value?.$el.getScrollElement();
  // clientHeight 0 es que la pantalla no se está mostrando (por ejemplo, mientras entra): no se puede saber si llena
  if (!zona || zona.clientHeight === 0) return;
  if (zona.scrollHeight <= zona.clientHeight && eventos.hayMas && !eventos.errorMas) eventos.cargarMas();
}
watch(() => eventos.eventos.length, llenarPantalla);
// Si la carga terminó con la pantalla todavía oculta, se comprueba cuando ya se ve
onIonViewDidEnter(llenarPantalla);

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

<style scoped>
.usuario {
  margin: 0;
  padding: 8px 16px;
  color: var(--ion-color-medium);
  font-size: 0.85rem;
}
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
.final {
  padding: 16px;
  text-align: center;
  color: var(--ion-color-medium);
}
</style>
