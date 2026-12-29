const VERSION = '__VERSION__'
const SHELL_CACHE = '__SHELL_CACHE__'
const PUSH_CACHE = '__PUSH_CACHE__'
const PUSH_CONFIG_PATH = '__PUSH_CONFIG_PATH__'
const OPEN_MESSAGE_TYPE = '__OPEN_MESSAGE_TYPE__'
const STATIC_PREFIX = 'memo-static-'
const STATIC_CACHE = `${STATIC_PREFIX}${VERSION}`
const ASSET_LIST_PATH = '/sw-assets.json'
const APP_PATH = '/app'
const INBOX_PATH = '/app/inbox'
const NOTIFICATION_ICON = '/icons/icon-192.png'
/** Its address carries what another app has shared. That must not end up in the logs of the server. */
const QUICK_NOTE_PATH = '/app/quick'
const STATIC_PATH = /^\/(?:_next\/static|icons)\//
const BUILD_PREFIX = '/_next/static/'
const DOWNLOAD_CONCURRENCY = 4
const SHELL_WAIT_MS = 4000
const SERVER_ERROR = 500
const NOT_FOUND = 404
const SNOOZE_MS = 10 * 60 * 1000

const createOfflineResponse = () => new Response('Offline', { status: 503 })

const isAppPath = (pathname) => pathname === APP_PATH || pathname.startsWith(`${APP_PATH}/`)

const isShell = (response) => response.ok && !response.redirected && (response.headers.get('Content-Type') ?? '').startsWith('text/html')

/** The name of a file of the build carries its content, so an older copy is as good. */
const findCopy = (path) => (path.startsWith(BUILD_PREFIX) ? caches.match(path) : undefined)

const download = async (path, cacheMode) => {
    const response = await fetch(path, { cache: cacheMode })
    if (response.ok) return response

    await response.body?.cancel()
    throw new Error(`${path}: ${response.status}`)
}

const storeAll = async (cache, paths) => {
    const queue = [...paths]

    const storeNext = async () => {
        for (let path = queue.shift(); path !== undefined; path = queue.shift())
            await cache.put(path, (await findCopy(path)) ?? (await download(path, path.startsWith(BUILD_PREFIX) ? 'default' : 'no-cache')))
    }

    await Promise.all(Array.from({ length: DOWNLOAD_CONCURRENCY }, storeNext))
}

const keepShell = async (response) => {
    if (!isShell(response)) return
    await (await caches.open(SHELL_CACHE)).put(APP_PATH, response)
}

const install = async () => {
    const { version, assets } = await (await download(ASSET_LIST_PATH, 'no-store')).json()
    if (version !== VERSION) throw new Error(`${ASSET_LIST_PATH}: ${version}`)

    try {
        await storeAll(await caches.open(STATIC_CACHE), assets)
    } catch (error) {
        await caches.delete(STATIC_CACHE)
        throw error
    }
    await keepShell(await fetch(APP_PATH, { cache: 'no-store' }))
    await self.skipWaiting()
}

const activate = async () => {
    const names = (await caches.keys()).filter((name) => name.startsWith(STATIC_PREFIX) && name !== STATIC_CACHE)
    await Promise.all(names.slice(0, -1).map((name) => caches.delete(name)))
    await self.clients.claim()
}

const fetchPage = (request) => (new URL(request.url).pathname === QUICK_NOTE_PATH ? fetch(QUICK_NOTE_PATH, { redirect: 'manual' }) : fetch(request))

const answerApp = async (event) => {
    const cached = await (await caches.open(SHELL_CACHE)).match(APP_PATH)
    const answer = fetchPage(event.request).then(
        (response) => {
            event.waitUntil(keepShell(response.clone()).catch(() => undefined))
            return response
        },
        () => undefined,
    )
    if (cached === undefined) return (await answer) ?? createOfflineResponse()

    const waited = new Promise((resolve) => setTimeout(() => resolve(undefined), SHELL_WAIT_MS))
    event.waitUntil(answer)
    const response = await Promise.race([answer, waited])
    return response === undefined || response.status >= SERVER_ERROR ? cached : response
}

const answerAsset = async (request, pathname) => {
    const cached = await caches.match(pathname, { ignoreVary: true })
    if (cached) return cached

    try {
        const response = await fetch(request)
        if (response.ok) await (await caches.open(STATIC_CACHE)).put(pathname, response.clone()).catch(() => undefined)
        return response
    } catch {
        return createOfflineResponse()
    }
}

/** The app leaves the address of the hub and the words of the user. Without them a notification still says that there is something. */
const readPushConfig = async () => {
    try {
        const kept = await (await caches.open(PUSH_CACHE)).match(PUSH_CONFIG_PATH)
        return kept === undefined ? null : await kept.json()
    } catch {
        return null
    }
}

const readMessage = (event) => {
    try {
        return event.data?.json() ?? {}
    } catch {
        return {}
    }
}

const writeTwoDigits = (value) => String(value).padStart(2, '0')

const writeMoment = (value) => {
    const date = new Date(value)
    const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(writeTwoDigits).join('-')
    return `${day} ${[date.getHours(), date.getMinutes()].map(writeTwoDigits).join(':')}`
}

const writeDetail = ({ kind, data }) => {
    if (kind === 'reminder') return data?.at ? writeMoment(data.at) : ''
    return data?.text ?? data?.name ?? ''
}

/** Whoever is invited does not see the memo before they accept, which the list of notifications offers. */
const findHref = ({ kind, pageId }) => (pageId && kind !== 'invite' ? `${APP_PATH}/p/${pageId}?in=inbox` : INBOX_PATH)

/** A title that is missing was hidden by the user, and an empty one was never given. */
const findTitle = ({ title }, texts) => {
    if (title === undefined || title === null) return texts?.app ?? 'Memo'
    return title === '' ? (texts?.nameless ?? 'Memo') : title
}

const showPush = async (event) => {
    const message = readMessage(event)
    const { kind, scheduleId, notificationId } = message
    const texts = (await readPushConfig())?.texts
    const isReminder = kind === 'reminder' && Boolean(scheduleId)

    await self.registration.showNotification(findTitle(message, texts), {
        body: [texts?.kinds[kind] ?? texts?.kinds.other, writeDetail(message)].filter(Boolean).join(': '),
        icon: NOTIFICATION_ICON,
        tag: scheduleId ?? String(notificationId ?? kind ?? ''),
        renotify: true,
        actions:
            isReminder && texts
                ? [
                      { action: 'complete', title: texts.complete },
                      { action: 'snooze', title: texts.snooze },
                  ]
                : [],
        data: { href: findHref(message), scheduleId, notificationId },
    })
}

const sendToHub = async (path, body) => {
    const config = await readPushConfig()
    if (config === null) return false

    try {
        const response = await fetch(`${config.hubUrl}/api/memo/${path}`, {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        })
        return response.ok || response.status === NOT_FOUND
    } catch {
        return false
    }
}

const openApp = async (href) => {
    const pages = await self.clients.matchAll({ type: 'window' })
    const page = pages.find(({ url }) => isAppPath(new URL(url).pathname))
    if (page === undefined) return self.clients.openWindow(href)

    const focused = await page.focus()
    focused.postMessage({ type: OPEN_MESSAGE_TYPE, href })
}

const finishSchedule = async (action, { title, data }) => {
    const { scheduleId } = data
    const until = new Date(Date.now() + SNOOZE_MS).toISOString()
    const isDone = await (action === 'snooze'
        ? sendToHub(`schedules/${scheduleId}/snooze`, { until })
        : sendToHub(`schedules/${scheduleId}/complete`, {}))
    if (isDone) return

    const texts = (await readPushConfig())?.texts
    await self.registration.showNotification(title, { body: texts?.failed ?? '', icon: NOTIFICATION_ICON, tag: scheduleId, data })
}

const answerPress = async ({ action, notification }) => {
    notification.close()
    if (action === 'complete' || action === 'snooze') return finishSchedule(action, notification)

    const { href, notificationId } = notification.data ?? {}
    await Promise.all([
        openApp(href ?? INBOX_PATH),
        notificationId === undefined ? undefined : sendToHub('notifications/read', { ids: [notificationId], value: true }),
    ])
}

self.addEventListener('install', (event) => event.waitUntil(install()))

self.addEventListener('activate', (event) => event.waitUntil(activate()))

self.addEventListener('fetch', (event) => {
    const { request } = event
    const { origin, pathname } = new URL(request.url)
    if (request.method !== 'GET' || origin !== self.location.origin) return

    if (request.mode === 'navigate' && isAppPath(pathname)) event.respondWith(answerApp(event))
    else if (STATIC_PATH.test(pathname)) event.respondWith(answerAsset(request, pathname))
})

self.addEventListener('push', (event) => event.waitUntil(showPush(event)))

self.addEventListener('notificationclick', (event) => event.waitUntil(answerPress(event)))
