import { beforeEach, describe, expect, it } from 'bun:test'
import { join } from 'node:path'
import { PWA_CACHE_PREFIX } from '@shared/mail/constants/pwa'

const ORIGIN = 'https://mail.example.com'
const CACHE_NAME = 'mail-pwa-now'
const OLD_CACHE_NAMES = ['mail-pwa-v2', 'mail-pwa-before'] as const

type FakeRequest = { url: string; method: string; mode: string }
type FakeResponse = { ok: boolean; type: string; redirected: boolean; body: string; clone: () => FakeResponse }
type FetchEvent = { request: FakeRequest; respondWith: (response: Promise<FakeResponse | undefined>) => void }
type LifecycleEvent = { waitUntil: (work: Promise<unknown>) => void }
type Listeners = {
    install?: (event: LifecycleEvent) => void
    activate?: (event: LifecycleEvent) => void
    fetch?: (event: FetchEvent) => void
}

const template = await Bun.file(join(import.meta.dir, '../../../scripts/mail/sw-template.js')).text()
const source = template.replaceAll('__CACHE_PREFIX__', PWA_CACHE_PREFIX).replaceAll('__VERSION__', 'now')

const toUrl = (target: FakeRequest | string) => new URL(typeof target === 'string' ? target : target.url, ORIGIN).href

const createResponse = (body: string): FakeResponse => ({ ok: true, type: 'basic', redirected: false, body, clone: () => createResponse(body) })

let stores: Map<string, Map<string, FakeResponse>>
let listeners: Listeners
let isOffline: boolean

const openStore = (name: string) => {
    const store = stores.get(name) ?? new Map<string, FakeResponse>()
    stores.set(name, store)
    return store
}

const fakeCaches = {
    open: async (name: string) => {
        const store = openStore(name)
        return {
            addAll: async (paths: string[]) => paths.forEach((path) => store.set(toUrl(path), createResponse(path))),
            put: async (request: FakeRequest, response: FakeResponse) => store.set(toUrl(request), response),
            match: async (target: FakeRequest | string) => store.get(toUrl(target)),
        }
    },
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
    match: async (target: FakeRequest | string) => [...stores.values()].map((store) => store.get(toUrl(target))).find(Boolean),
}

const fakeFetch = async (request: FakeRequest) => {
    if (isOffline) throw new Error('offline')
    return createResponse(request.url)
}

const runLifecycle = async (type: 'install' | 'activate') => {
    const works: Promise<unknown>[] = []
    listeners[type]?.({ waitUntil: (work) => works.push(work) })
    await Promise.all(works)
}

const request = async (path: string, mode = 'cors') => {
    const responses: Promise<FakeResponse | undefined>[] = []
    listeners.fetch?.({ request: { url: toUrl(path), method: 'GET', mode }, respondWith: (response) => responses.push(response) })
    const response = await responses[0]
    await new Promise((resolve) => setTimeout(resolve, 0))
    return response
}

const navigate = (path: string) => request(path, 'navigate')

const readCachedPaths = () => [...stores.values()].flatMap((store) => [...store.keys()]).map((url) => url.replace(ORIGIN, ''))

beforeEach(() => {
    stores = new Map()
    listeners = {}
    isOffline = false
    const scope = {
        location: { origin: ORIGIN },
        clients: { claim: async () => undefined },
        skipWaiting: async () => undefined,
        addEventListener: <T extends keyof Listeners>(type: T, listener: Listeners[T]) => {
            listeners[type] = listener
        },
    }
    new Function('self', 'caches', 'fetch', source)(scope, fakeCaches, fakeFetch)
})

describe('서비스 워커', () => {
    it('검색어나 메일 id 가 든 주소와 API 응답을 저장하지 않는다', async () => {
        await navigate('/ko/mail?q=secret-term')
        await navigate('/ko/mail?accountId=11&messageId=1003')
        await request('/ko/mail?messageId=1003&_rsc=abc')
        await request('/ko/mail?q=secret-term&_rsc=abc')
        await request('/api/mail/messages')
        await request('/api/auth/get-session')

        expect(readCachedPaths()).toEqual([])
    })

    it('쿼리가 없는 화면과 정적 파일은 저장한다', async () => {
        await navigate('/ko/mail')
        await request('/_next/static/chunks/app.js?dpl=dpl_1')
        await request('/icons/icon-192x192.png')

        expect(readCachedPaths()).toEqual(['/ko/mail', '/_next/static/chunks/app.js?dpl=dpl_1', '/icons/icon-192x192.png'])
    })

    it('오프라인이면 쿼리가 있는 주소에도 저장해 둔 같은 화면을 돌려준다', async () => {
        await navigate('/ko/mail')
        isOffline = true

        expect((await navigate('/ko/mail'))?.body).toBe(`${ORIGIN}/ko/mail`)
        expect((await navigate('/ko/mail?messageId=1003'))?.body).toBe(`${ORIGIN}/ko/mail`)
        expect(await navigate('/ko/mail/settings')).toBeUndefined()
    })

    it('활성화하면 바로 앞 버전만 남기고 더 오래된 것을 지운다', async () => {
        OLD_CACHE_NAMES.forEach((name) => openStore(name).set(`${ORIGIN}/ko/mail`, createResponse(name)))
        openStore('other').set(`${ORIGIN}/other`, createResponse('other'))

        await runLifecycle('install')
        await runLifecycle('activate')

        expect([...stores.keys()]).toEqual(['mail-pwa-before', 'other', CACHE_NAME])
    })

    it('새 버전에 받아 둔 화면이 있으면 앞 버전의 것보다 먼저 쓴다', async () => {
        const [, before] = OLD_CACHE_NAMES
        openStore(before).set(`${ORIGIN}/ko/mail`, createResponse('old'))
        openStore(before).set(`${ORIGIN}/ko/mail/settings`, createResponse('old settings'))
        await navigate('/ko/mail')
        isOffline = true

        expect((await navigate('/ko/mail'))?.body).toBe(`${ORIGIN}/ko/mail`)
        expect((await navigate('/ko/mail/settings'))?.body).toBe('old settings')
    })
})
