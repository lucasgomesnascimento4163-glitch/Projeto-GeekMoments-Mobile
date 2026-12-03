const CACHE_NAME = "geekmoments-v11";
const SHELL = [
  "./",
  "./index.html",
  "./registrar.html",
  "./diario.html",
  "./colecoes.html",
  "./perfil.html",
  "./offline.html",
  "./style.css",
  "./style.css?v=10",
  "./app.js",
  "./db.js",
  "./sync.js",
  "./nativos.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(nomes => Promise.all(
      nomes.filter(nome => nome !== CACHE_NAME).map(nome => caches.delete(nome))
    )).then(() => self.clients.claim())
  );
});

function cacheFirst(request) {
  return caches.match(request).then(resposta => resposta || fetch(request).then(respostaRede => {
    if (respostaRede.ok) {
      const copia = respostaRede.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(request, copia));
    }
    return respostaRede;
  }));
}

function networkFirst(request) {
  return fetch(request).then(respostaRede => {
    if (respostaRede.ok) {
      const copia = respostaRede.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(request, copia));
    }
    return respostaRede;
  }).catch(() => caches.match(request));
}

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request).then(resposta => resposta || caches.match("./offline.html")));
  } else {
    event.respondWith(cacheFirst(request));
  }
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(clients.openWindow("./index.html"));
});
