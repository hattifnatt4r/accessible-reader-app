/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core';
import { createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { StaleWhileRevalidate } from 'workbox-strategies';

declare const self: ServiceWorkerGlobalScope;

self.skipWaiting();
clientsClaim();

precacheAndRoute(self.__WB_MANIFEST);

registerRoute(new NavigationRoute(createHandlerBoundToURL(import.meta.env.BASE_URL + 'index.html')));

registerRoute(
  ({ url, request }) => url.origin === self.location.origin && request.method === 'GET',
  new StaleWhileRevalidate({ cacheName: 'static' }),
);
