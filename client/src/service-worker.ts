/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core';
import { createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { StaleWhileRevalidate } from 'workbox-strategies';
import publicAssets from './publicAssets.json';

declare const self: ServiceWorkerGlobalScope;

self.skipWaiting();
clientsClaim();

precacheAndRoute([...self.__WB_MANIFEST, ...publicAssets]);

registerRoute(new NavigationRoute(createHandlerBoundToURL(process.env.PUBLIC_URL + '/index.html')));

registerRoute(
  ({ url, request }) => url.origin === self.location.origin && request.method === 'GET',
  new StaleWhileRevalidate({ cacheName: 'static' }),
);
