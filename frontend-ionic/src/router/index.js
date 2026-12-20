import { createRouter, createWebHistory } from '@ionic/vue-router';

import { useSesionStore } from '@/stores/sesion.js';
import DetalleEventoPage from '@/pages/DetalleEventoPage.vue';
import EditarEventoPage from '@/pages/EditarEventoPage.vue';
import EventosPage from '@/pages/EventosPage.vue';
import LoginPage from '@/pages/LoginPage.vue';
import NuevaPropuestaPage from '@/pages/NuevaPropuestaPage.vue';
import NuevoEventoPage from '@/pages/NuevoEventoPage.vue';
import PropuestasPage from '@/pages/PropuestasPage.vue';
import TabsPage from '@/pages/TabsPage.vue';

export const routes = [
  { path: '/login', name: 'login', component: LoginPage },
  // Las pantallas privadas son hijas de TabsPage, que pone la barra de tabs. Cada tab tiene su pila de pantallas.
  // Las rutas con meta.privada solo se abren con la sesión iniciada.
  {
    path: '/',
    component: TabsPage,
    meta: { privada: true },
    children: [
      { path: '', redirect: '/eventos' },
      { path: 'eventos', name: 'eventos', component: EventosPage, meta: { privada: true } },
      // /eventos/nuevo va antes de /eventos/:id para que "nuevo" no se tome como un id
      {
        path: 'eventos/nuevo',
        name: 'nuevo-evento',
        component: NuevoEventoPage,
        meta: { privada: true, soloOrganizador: true },
      },
      { path: 'eventos/:id', name: 'detalle-evento', component: DetalleEventoPage, meta: { privada: true } },
      // Que el evento sea del usuario lo comprueba la pantalla, porque hace falta cargarlo
      { path: 'eventos/:id/editar', name: 'editar-evento', component: EditarEventoPage, meta: { privada: true } },
      { path: 'propuestas', name: 'propuestas', component: PropuestasPage, meta: { privada: true } },
      {
        path: 'propuestas/nueva',
        name: 'nueva-propuesta',
        component: NuevaPropuestaPage,
        meta: { privada: true, soloDj: true },
      },
    ],
  },
  // Cualquier ruta que no existe lleva a /, que redirige según haya sesión o no
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

/**
 * Guarda de navegación: sin sesión las pantallas privadas llevan al login,
 * y con sesión el login lleva al listado. Las pantallas solo para organizadores
 * llevan al listado de eventos y las solo para DJ al de propuestas si el usuario no tiene ese rol.
 */
export function guardaSesion(to) {
  const sesion = useSesionStore();
  if (to.meta.privada && !sesion.haySesion) return { name: 'login' };
  if (to.meta.soloOrganizador && !sesion.esOrganizador) return { name: 'eventos' };
  if (to.meta.soloDj && !sesion.esDj) return { name: 'propuestas' };
  if (to.name === 'login' && sesion.haySesion) return { name: 'eventos' };
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach(guardaSesion);

export default router;
