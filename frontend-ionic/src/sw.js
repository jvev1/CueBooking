/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

import { registrarPush } from './sw-push.js';

// Precaché de los archivos del build (lo mismo que hacía generateSW en la iteración 15)
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

// Las rutas de la app (/eventos, /propuestas...) se abren con el index.html, también sin conexión
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')));

// registerType autoUpdate: la versión nueva se activa sola
self.skipWaiting();
clientsClaim();

registrarPush(self);
