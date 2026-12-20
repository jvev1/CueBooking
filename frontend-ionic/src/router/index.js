import { createRouter, createWebHistory } from '@ionic/vue-router';

import { useSesionStore } from '@/stores/sesion.js';
import DetalleEventoPage from '@/pages/DetalleEventoPage.vue';
import EventosPage from '@/pages/EventosPage.vue';
import LoginPage from '@/pages/LoginPage.vue';

export const routes = [
  { path: '/', redirect: '/eventos' },
  { path: '/login', name: 'login', component: LoginPage },
  // Las rutas con meta.privada solo se abren con la sesión iniciada
  { path: '/eventos', name: 'eventos', component: EventosPage, meta: { privada: true } },
  { path: '/eventos/:id', name: 'detalle-evento', component: DetalleEventoPage, meta: { privada: true } },
  // Cualquier ruta que no existe lleva a /, que redirige según haya sesión o no
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

/**
 * Guarda de navegación: sin sesión las pantallas privadas llevan al login,
 * y con sesión el login lleva al listado.
 */
export function guardaSesion(to) {
  const sesion = useSesionStore();
  if (to.meta.privada && !sesion.haySesion) return { name: 'login' };
  if (to.name === 'login' && sesion.haySesion) return { name: 'eventos' };
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach(guardaSesion);

export default router;
