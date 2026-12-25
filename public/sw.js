const CACHE_VERSION = "ackyeshero-v4";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const PAGES_CACHE = `${CACHE_VERSION}-pages`;
const IMAGES_CACHE = `${CACHE_VERSION}-images`;
const IS_LOCAL_HOST =
  self.location.hostname === "localhost" ||
  self.location.hostname === "127.0.0.1" ||
  self.location.hostname === "[::1]";

const ALLOWED_CACHES = new Set([STATIC_CACHE, PAGES_CACHE, IMAGES_CACHE]);

const PRECACHE_SHELL_URLS = [
  "/manifest.webmanifest",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/apple-touch-icon.png",
  "/images/logo-share.png",
];

const EXCLUDED_PATH_PREFIXES = ["/admin", "/api/", "/sign-in", "/sign-up"];

function isExcludedPath(pathname) {
  return EXCLUDED_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function isNextInternalDynamicRequest(request, url) {
  if (url.searchParams.has("_rsc")) return true;
  if (
    request.headers.get("RSC") ||
    request.headers.get("Next-Router-State-Tree") ||
    request.headers.get("Next-Router-Prefetch") ||
    request.headers.get("Next-Action")
  ) {
    return true;
  }
  return false;
}

function isCacheableBasicResponse(response) {
  if (!response || !response.ok || response.redirected || response.type !== "basic") {
    return false;
  }
  const cacheControl = response.headers.get("Cache-Control") || "";
  return !cacheControl.includes("no-store") && !cacheControl.includes("private");
}

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  const excess = keys.length - maxEntries;
  await Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)));
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);

      // Pré-cache critique de /offline sans jamais enregistrer une réponse redirigée
      const offlineRes = await fetch(new Request("/offline", { cache: "reload" }));
      if (!offlineRes.ok || offlineRes.redirected || offlineRes.type !== "basic") {
        throw new Error("Échec du pré-cache de /offline");
      }
      await cache.put("/offline", offlineRes);

      await Promise.allSettled(
        PRECACHE_SHELL_URLS.map(async (url) => {
          const res = await fetch(new Request(url, { cache: "reload" }));
          if (res.ok && !res.redirected && res.type === "basic") {
            await cache.put(url, res);
          }
        })
      );

      // Premier déploiement sans SW actif (ou hôte local) : activation immédiate.
      // Sinon, laisser l'utilisateur déclencher la mise à jour proprement.
      if (!self.registration.active || IS_LOCAL_HOST) {
        await self.skipWaiting();
      }
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => !ALLOWED_CACHES.has(key))
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isExcludedPath(url.pathname)) return;

  // Ne jamais mettre en cache les requêtes internes RSC / App Router ;
  // hors ligne, renvoyer 503 évite un rejet "Failed to fetch" non capturé et laisse Next basculer en navigation HTML.
  if (isNextInternalDynamicRequest(request, url)) {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response("", {
            status: 503,
            statusText: "Offline",
            headers: { "X-PWA-Offline": "1" },
          })
      )
    );
    return;
  }

  // 1. Pages HTML : NetworkFirst avec repli cache puis page hors connexion
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const networkRes = await fetch(request);
          if (networkRes.status >= 500) {
            const cachedOnServerError = await caches.match(request);
            if (cachedOnServerError && !cachedOnServerError.redirected) {
              return cachedOnServerError;
            }
          }
          if (isCacheableBasicResponse(networkRes)) {
            const pagesCache = await caches.open(PAGES_CACHE);
            await pagesCache.put(request, networkRes.clone());
            trimCache(PAGES_CACHE, 25).catch(() => {});
          }
          return networkRes;
        } catch {
          const cachedPage = await caches.match(request);
          if (cachedPage && !cachedPage.redirected) return cachedPage;
          const offlineFallback = await caches.match("/offline");
          if (offlineFallback && !offlineFallback.redirected) return offlineFallback;
          return new Response("Hors connexion", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        }
      })()
    );
    return;
  }

  // 2. Bundles Next.js immuables (JS/CSS/fonts hashés) : CacheFirst en prod uniquement
  if (url.pathname.startsWith("/_next/static/")) {
    if (IS_LOCAL_HOST) {
      return;
    }
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        const networkRes = await fetch(request);
        if (networkRes.ok && !networkRes.redirected && networkRes.type === "basic") {
          const staticCache = await caches.open(STATIC_CACHE);
          staticCache.put(request, networkRes.clone()).catch(() => {});
        }
        return networkRes;
      })()
    );
    return;
  }

  // 3. Images publiques, icônes et polices locales : StaleWhileRevalidate borné
  if (
    url.pathname.startsWith("/images/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/_next/image") ||
    request.destination === "font"
  ) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        const networkPromise = fetch(request)
          .then(async (networkRes) => {
            if (networkRes.ok && !networkRes.redirected && networkRes.type === "basic") {
              const imagesCache = await caches.open(IMAGES_CACHE);
              await imagesCache.put(request, networkRes.clone());
              trimCache(IMAGES_CACHE, 60).catch(() => {});
            }
            return networkRes;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }

        const fresh = await networkPromise;
        return (
          fresh ||
          new Response("", {
            status: 504,
            statusText: "Gateway Timeout",
          })
        );
      })()
    );
  }
});
