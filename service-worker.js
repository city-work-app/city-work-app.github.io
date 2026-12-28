const CACHE_NAME = 'kineplus-v228';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/js/kstore.js',
  '/js/data.js',
  '/js/content.js',
  '/js/quiz.js',
  '/js/ui.js',
  '/js/premium.js',
  '/site.webmanifest',
  '/apple-touch-icon.png',
  '/favicon-96x96.png',
  '/favicon.svg',
  '/favicon.ico'
];

// Install : mise en cache des assets statiques
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

// Activate : suppression des anciens caches (v101 : les voix et modèles IA téléchargés sont gardés)
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME && !/^(kc-hors-ligne|kc-tts|kc-voix|kc-amb|transformers|webllm)/.test(k)).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch : cache-first pour assets statiques, réseau pour Supabase
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Ne jamais intercepter les requêtes Supabase (sync en temps réel)
  if (url.hostname.includes('supabase.co')) return;
  // v216 « Garder hors ligne » (js/kc-hors-ligne.js) : police, lecteur de PDF et images d'autres sites, repris de la copie quand le réseau manque
  if (url.hostname !== self.location.hostname) {
    const lib = /^(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)$/.test(url.hostname);
    if (event.request.method !== 'GET' || !(lib || (!self.navigator.onLine && event.request.destination === 'image'))) return;
    event.respondWith(fetch(event.request).catch(() => caches.match(event.request.url).then(c => c || Response.error())));
    return;
  }
  // v100 : toujours relu en ligne (bandeau « nouvelle version », js/kc-mise-a-jour.js)
  if (url.pathname.endsWith('/service-worker.js')) return;
  // v206 : vidéos de l'aide lues par morceaux par le navigateur, jamais gardées ici
  if (url.pathname.includes('/aide/')) return;

  // v216 : pages « QCM gratuits » faites pour Google : lues en ligne, jamais mélangées à l'appli
  if (url.pathname.includes('/qcm/')) return;

  // 14 nov. 2026 : la page elle-même (index.html) vient d'abord du réseau, le cache ne sert que hors connexion.
  // Ainsi un seul rechargement suffit après une mise en ligne (les fichiers modifiés ont un nouveau ?v=).
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).then(response => {
        if (response && response.status === 200 && response.type === 'basic' && /(^\/|\/index\.html)$/.test(url.pathname)) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put('/index.html', clone));
        }
        return response;
      }).catch(() => caches.match(event.request).then(c => c || caches.match('/index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        // Mettre en cache les nouvelles ressources valides
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      });
    })
  );
});
