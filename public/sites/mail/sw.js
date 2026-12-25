const CACHE_NAME = 'mail-pwa-v2'

const PRECACHE_ASSETS = ['/icons/icon-192x192.png', '/icons/icon-512x512.png']

const STATIC_PATH_PREFIXES = ['/_next/static/', '/icons/']

const isStaticAsset = (url) => STATIC_PATH_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(CACHE_NAME)
            .then((cache) => cache.addAll(PRECACHE_ASSETS))
            .then(() => self.skipWaiting()),
    )
})

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
            .then(() => self.clients.claim()),
    )
})

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return

    const url = new URL(event.request.url)
    if (url.origin !== self.location.origin) return

    const isNavigation = event.request.mode === 'navigate'
    if (!isNavigation && !isStaticAsset(url)) return

    const isCacheable = !isNavigation || url.search === ''

    event.respondWith(
        fetch(event.request)
            .then((response) => {
                if (isCacheable && response.ok && response.type === 'basic' && !response.redirected) {
                    const clone = response.clone()
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone))
                }
                return response
            })
            .catch(() => caches.match(isNavigation ? url.pathname : event.request)),
    )
})
