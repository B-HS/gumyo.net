const CACHE_PREFIX = '__CACHE_PREFIX__'
const CACHE_NAME = `${CACHE_PREFIX}__VERSION__`

const PRECACHE_ASSETS = ['/icons/icon-192x192.png', '/icons/icon-512x512.png']

const STATIC_PATH_PREFIXES = ['/_next/static/', '/icons/']

const isStaticAsset = (url) => STATIC_PATH_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))

/** The version before stays, because it holds the page that is open now until the next visit. Everything older goes. */
const deleteOldCaches = async () => {
    const names = (await caches.keys()).filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
    await Promise.all(names.slice(0, -1).map((name) => caches.delete(name)))
}

const findCopy = async (target) => (await (await caches.open(CACHE_NAME)).match(target)) ?? caches.match(target)

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(CACHE_NAME)
            .then((cache) => cache.addAll(PRECACHE_ASSETS))
            .then(() => self.skipWaiting()),
    )
})

self.addEventListener('activate', (event) => {
    event.waitUntil(deleteOldCaches().then(() => self.clients.claim()))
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
            .catch(() => findCopy(isNavigation ? url.pathname : event.request)),
    )
})
