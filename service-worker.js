
const CACHE_NAME = "nenfy-gestao-v1.2";

const ARQUIVOS = [
    "./admin.html",
    "./admin.css",
    "./admin.js",
    "./manifest.json"
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ARQUIVOS);
        })
    );

    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then((nomes) => {
            return Promise.all(
                nomes
                    .filter((nome) =>
                        nome.startsWith("nenfy-gestao-") &&
                        nome !== CACHE_NAME
                    )
                    .map((nome) => caches.delete(nome))
            );
        })
    );

    self.clients.claim();
});

self.addEventListener("fetch", (event) => {
    if (event.request.method !== "GET") return;

    event.respondWith(
        fetch(event.request).catch(() => {
            return caches.match(event.request)
                .then((resposta) => resposta || Response.error());
        })
    );
});
