/* =====================================================
   FOREKEY - SERVICE WORKER (sw.js)
   Caches the static app shell for offline play
===================================================== */

const CACHE_NAME = 'forekey-v1';

const APP_SHELL_ASSETS = [
    './',
    './index.html',
    './typing.html',
    './games.html',
    './privacy.html',
    './terms.html',
    './about.html',
    './manifest.json',
    './assets/logo.png',
    './css/style.css',
    './css/themes.css',
    './css/games.css',
    './css/responsive.css',
    './js/app.js',
    './js/geolocation.js',
    './js/offline.js',
    './js/storage.js',
    './js/themes.js',
    './js/typing.js',
    './js/utils.js',
    './js/weather.js',
    './games/tic-tac-toe.js',
    './games/snake.js'
];

// Install: Pre-cache all static app shell files
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(APP_SHELL_ASSETS);
        })
    );
    self.skipWaiting();
});

// Activate: Remove outdated caches
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.map((key) => {
                    if (key !== CACHE_NAME) {
                        return caches.delete(key);
                    }
                    return null;
                })
            );
        })
    );
    self.clients.claim();
});

// Fetch: Serve same-origin static assets cache-first; let external API calls hit network
self.addEventListener('fetch', (event) => {
    const request = event.request;

    if (request.method !== 'GET') {
        return;
    }

    const requestUrl = new URL(request.url);

    // Let external API calls (Open-Meteo, BigDataCloud, etc.) go directly to the network
    if (requestUrl.origin !== self.location.origin) {
        return;
    }

    event.respondWith(
        caches.match(request).then((cachedResponse) => {
            if (cachedResponse) {
                return cachedResponse;
            }
            return fetch(request).then((networkResponse) => {
                if (networkResponse && networkResponse.status === 200) {
                    const responseClone = networkResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(request, responseClone);
                    });
                }
                return networkResponse;
            });
        })
    );
});
