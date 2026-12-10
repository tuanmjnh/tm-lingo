// TM-Lingo Service Worker: Offline Cache API Strategy + Web Push Notifications
const CACHE_SHELL = 'tm-lingo-shell-v5';
const CACHE_LESSON = 'tm-lingo-lesson-assets-v2';
const CACHE_STORY = 'tm-lingo-story-assets-v2';
const CACHE_RUNTIME = 'tm-lingo-runtime-media-v2';
const CACHE_PIPER_WASM = 'tm-lingo-piper-wasm-v1';

const ACTIVE_CACHES = new Set([
  CACHE_SHELL,
  CACHE_LESSON,
  CACHE_STORY,
  CACHE_RUNTIME,
  CACHE_PIPER_WASM,
  'tm-lingo-tts-audio-v2',
]);

const SHELL_PRECACHE_URLS = [
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/apple-touch-icon-180x180.png',
  '/icons/favicon-32x32.png',
  '/icon.svg',
];

const NEVER_CACHE_PREFIXES = [
  '/_next/',
  '/admin',
  '/auth/',
  '/__/auth/',
  '/__/firebase/',
  '/api/v1/auth/',
  '/api/v1/admin/',
  '/api/v1/notifications/',
];

const AUTH_BYPASS_HOSTS = new Set([
  'accounts.google.com',
  'apis.google.com',
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
  'oauth2.googleapis.com',
]);

const OAUTH_QUERY_KEYS = ['code', 'state', 'id_token', 'access_token', 'oauth_token'];

function isAuthOrIdentityUrl(urlObj) {
  const host = urlObj.hostname.toLowerCase();
  if (AUTH_BYPASS_HOSTS.has(host) || host.endsWith('.firebaseapp.com')) {
    return true;
  }
  if (urlObj.origin === self.location.origin) {
    for (const blocked of NEVER_CACHE_PREFIXES) {
      if (urlObj.pathname.startsWith(blocked)) return true;
    }
    if (urlObj.search) {
      for (const key of OAUTH_QUERY_KEYS) {
        if (urlObj.searchParams.has(key)) return true;
      }
    }
  }
  return false;
}

const CACHEABLE_API_PREFIXES = [
  '/api/v1/lessons',
  '/api/v1/stories',
  '/api/v1/packages',
  '/api/v1/goals',
  '/api/v1/voices',
  '/api/v1/languages',
  '/api/v1/age-groups',
];

function isSafeCacheableUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl, self.location.origin);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    if (parsed.origin === self.location.origin) {
      for (const blocked of NEVER_CACHE_PREFIXES) {
        if (parsed.pathname.startsWith(blocked)) return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

function isSameOrigin(urlObj) {
  return urlObj.origin === self.location.origin;
}

function isCacheableApiPath(pathname) {
  return CACHEABLE_API_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function isPiperRuntimeAsset(urlObj) {
  const host = urlObj.hostname.toLowerCase();
  const path = urlObj.pathname.toLowerCase();
  if (
    host === 'cdn.jsdelivr.net' &&
    path.includes('piper-wasm') &&
    (path.endsWith('.wasm') || path.endsWith('.data'))
  ) {
    return true;
  }
  if (
    host === 'cdnjs.cloudflare.com' &&
    path.includes('onnxruntime-web') &&
    (path.endsWith('.wasm') || path.endsWith('.mjs') || path.endsWith('.js'))
  ) {
    return true;
  }
  return false;
}

function isMediaOrStaticAsset(request, urlObj) {
  const dest = request.destination;
  if (dest === 'script' || dest === 'style' || dest === 'document') return false;
  if (dest === 'image' || dest === 'audio' || dest === 'font') return true;
  if (
    isSameOrigin(urlObj) &&
    (urlObj.pathname.startsWith('/images/') ||
      urlObj.pathname.startsWith('/uploads/'))
  ) {
    return true;
  }
  return false;
}

function isHtmlResponse(response) {
  if (!response || response.type === 'opaque') return false;
  const ct = (response.headers.get('content-type') || '').toLowerCase();
  return ct.includes('text/html');
}

async function fetchAndStoreAsset(cache, rawUrl) {
  if (!isSafeCacheableUrl(rawUrl)) return false;
  const parsed = new URL(rawUrl, self.location.origin);
  const sameOrigin = isSameOrigin(parsed);

  try {
    const req = new Request(parsed.toString(), {
      method: 'GET',
      mode: sameOrigin ? 'same-origin' : 'cors',
      credentials: sameOrigin ? 'same-origin' : 'omit',
    });
    const res = await fetch(req);
    if (res && res.ok) {
      await cache.put(parsed.toString(), res.clone());
      return true;
    }
  } catch {
    // Retry cross-origin media with no-cors so opaque illustrations remain usable offline
    if (!sameOrigin) {
      try {
        const opaqueReq = new Request(parsed.toString(), {
          method: 'GET',
          mode: 'no-cors',
          credentials: 'omit',
        });
        const opaqueRes = await fetch(opaqueReq);
        if (opaqueRes && opaqueRes.type === 'opaque') {
          await cache.put(parsed.toString(), opaqueRes.clone());
          return true;
        }
      } catch {
        return false;
      }
    }
  }
  return false;
}

async function precacheBucketAssets(bucket, urls, options = {}) {
  const cacheName = bucket === 'story' ? CACHE_STORY : CACHE_LESSON;
  const uniqueUrls = Array.from(
    new Set(
      (Array.isArray(urls) ? urls : [])
        .filter((u) => isSafeCacheableUrl(u))
        .slice(0, 120)
        .map((u) => new URL(u, self.location.origin).toString())
    )
  );

  if (uniqueUrls.length === 0) {
    return { cachedCount: 0, totalCount: 0 };
  }

  const cache = await caches.open(cacheName);

  // Only prune other entries when explicitly requested; otherwise support multiple offline packs
  if (options.pruneOthers) {
    try {
      const desiredSet = new Set(uniqueUrls);
      const existingKeys = await cache.keys();
      await Promise.all(
        existingKeys
          .filter((req) => !desiredSet.has(req.url))
          .map((req) => cache.delete(req))
      );
    } catch {
      // ignore cleanup errors
    }
  }

  // Fetch missing or refresh API responses in small parallel batches
  let cachedCount = 0;
  const batchSize = 5;
  for (let i = 0; i < uniqueUrls.length; i += batchSize) {
    const batch = uniqueUrls.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map(async (url) => {
        const parsed = new URL(url);
        const isApi = isSameOrigin(parsed) && parsed.pathname.startsWith('/api/');
        if (!isApi) {
          const hit = await cache.match(url);
          if (hit) return true;
        }
        return fetchAndStoreAsset(cache, url);
      })
    );
    cachedCount += results.filter(Boolean).length;
  }

  // Keep a generous FIFO safety ceiling so multi-pack caches never grow unbounded
  try {
    const maxBucketEntries = 260;
    const allKeys = await cache.keys();
    if (allKeys.length > maxBucketEntries) {
      const excess = allKeys.length - maxBucketEntries;
      await Promise.all(allKeys.slice(0, excess).map((req) => cache.delete(req)));
    }
  } catch {
    // ignore trim errors
  }

  return { cachedCount, totalCount: uniqueUrls.length };
}

async function trimRuntimeCache(maxEntries = 100) {
  try {
    const cache = await caches.open(CACHE_RUNTIME);
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    const excess = keys.length - maxEntries;
    await Promise.all(keys.slice(0, excess).map((k) => cache.delete(k)));
  } catch {
    // ignore
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_SHELL)
      .then((cache) =>
        Promise.all(
          SHELL_PRECACHE_URLS.map((url) => fetchAndStoreAsset(cache, url))
        )
      )
      .catch(() => undefined)
      .finally(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const names = await caches.keys();
        await Promise.all(
          names
            .filter((name) => !ACTIVE_CACHES.has(name))
            .map((name) => caches.delete(name))
        );
      } catch {
        // ignore cache cleanup errors
      }
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'PRECACHE_ASSETS') {
    const bucket = data.bucket === 'story' ? 'story' : 'lesson';
    const resourceId = typeof data.resourceId === 'string' ? data.resourceId : '';
    const urls = Array.isArray(data.urls) ? data.urls : [];

    event.waitUntil(
      precacheBucketAssets(bucket, urls)
        .then(async (stats) => {
          const payload = {
            type: 'PRECACHE_COMPLETE',
            bucket,
            resourceId,
            cachedCount: stats.cachedCount,
            totalCount: stats.totalCount,
            fullyCached: stats.totalCount > 0 && stats.cachedCount >= stats.totalCount,
          };
          if (event.source && 'postMessage' in event.source) {
            event.source.postMessage(payload);
            return;
          }
          const clients = await self.clients.matchAll({
            type: 'window',
            includeUncontrolled: true,
          });
          for (const client of clients) {
            client.postMessage(payload);
          }
        })
        .catch(() => undefined)
    );
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (request.headers.has('range')) return;

  let urlObj;
  try {
    urlObj = new URL(request.url);
  } catch {
    return;
  }
  if (urlObj.protocol !== 'http:' && urlObj.protocol !== 'https:') return;

  const sameOrigin = isSameOrigin(urlObj);

  // Strict NetworkOnly bypass for all auth, OAuth callbacks, Firebase helpers, Google IdP, admin, and HMR requests
  if (isAuthOrIdentityUrl(urlObj)) {
    return;
  }

  // 1. Navigation requests: Network-first with cached app shell fallback
  if (request.mode === 'navigate' && sameOrigin) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && urlObj.pathname === '/') {
            const copy = response.clone();
            caches.open(CACHE_SHELL).then((c) => c.put('/', copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(async () => {
          const cachedPage =
            (await caches.match(request)) || (await caches.match('/'));
          return cachedPage || Response.error();
        })
    );
    return;
  }

  // 2. Learning Content API GETs: Network-first with Cache API fallback
  if (sameOrigin && isCacheableApiPath(urlObj.pathname)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && !isHtmlResponse(response)) {
            const copy = response.clone();
            caches
              .open(CACHE_RUNTIME)
              .then((c) => c.put(request, copy))
              .then(() => trimRuntimeCache(100))
              .catch(() => undefined);
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return new Response(
            JSON.stringify({ error: 'Offline and no cached content available.' }),
            {
              status: 503,
              headers: { 'Content-Type': 'application/json' },
            }
          );
        })
    );
    return;
  }

  // 3. Piper WASM & ONNX Runtime binaries: Cache-first in dedicated bucket so offline TTS truly works offline
  if (isPiperRuntimeAsset(urlObj)) {
    event.respondWith(
      caches.open(CACHE_PIPER_WASM).then(async (cache) => {
        const cached = await cache.match(request.url);
        if (cached) return cached;
        const response = await fetch(request);
        if (response && response.ok) {
          cache.put(request.url, response.clone()).catch(() => undefined);
        }
        return response;
      })
    );
    return;
  }

  // 4. Storybook / Lesson Images, Audio & Media Assets: Cache-first (never cache HTML or JS)
  if (isMediaOrStaticAsset(request, urlObj)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (
              response &&
              !isHtmlResponse(response) &&
              (response.ok || response.type === 'opaque')
            ) {
              const copy = response.clone();
              caches
                .open(CACHE_RUNTIME)
                .then((c) => c.put(request, copy))
                .then(() => trimRuntimeCache(100))
                .catch(() => undefined);
            }
            return response;
          })
          .catch(() => cached);

        return cached || networkFetch;
      })
    );
  }
});

// ---------- Web Push & Notification Click Handlers ----------
self.addEventListener('push', (event) => {
  let payload = {
    title: 'TM-Lingo',
    body: 'Time for a gentle language story!',
    url: '/',
    tag: 'tm-lingo-notification',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: payload.tag,
      data: { url: payload.url || '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          if ('focus' in client) {
            client.focus();
            return;
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});
