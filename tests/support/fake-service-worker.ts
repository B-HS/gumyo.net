type Answer = Response | Promise<Response>
type WorkerEvent = { request?: Request; waitUntil: (work: Promise<unknown>) => void; respondWith: (answer: Answer) => void }

type WorkerOptions = {
    template: string
    values: Readonly<Record<string, string>>
    caches: ReturnType<typeof createStorage>
    server: ReturnType<typeof createServer>
}

const ORIGIN = 'https://site.example.test'

const toUrl = (input: string | Request) => new URL(typeof input === 'string' ? input : input.url, ORIGIN)

const createCache = () => {
    const entries = new Map<string, Response>()
    return {
        keys: async () => [...entries.keys()].map((url) => ({ url })),
        put: async (input: string | Request, response: Response) => void entries.set(toUrl(input).href, response),
        match: async (input: string | Request, { ignoreSearch = false } = {}) => {
            const { href, pathname } = toUrl(input)
            const key = [...entries.keys()].find((url) => (ignoreSearch ? new URL(url).pathname === pathname : url === href))
            return key === undefined ? undefined : entries.get(key)?.clone()
        },
    }
}

/** Plays `caches`. */
export const createStorage = () => {
    const stores = new Map<string, ReturnType<typeof createCache>>()
    const open = async (name: string) => stores.get(name) ?? stores.set(name, createCache()).get(name)!
    return {
        open,
        keys: async () => [...stores.keys()],
        delete: async (name: string) => stores.delete(name),
        match: async (input: string | Request, options: { ignoreSearch?: boolean }) => {
            for (const store of stores.values()) {
                const found = await store.match(input, options)
                if (found) return found
            }
        },
    }
}

/** Plays the server of the site. `broken` holds the paths that answer with an error, or `*` for all of them. */
export const createServer = (assets: string[], version = 'v1') => {
    const broken = new Map<string, number | 'offline'>()
    /** Paths that send on to somewhere else. */
    const redirected = new Set<string>()
    const requests: string[] = []
    /** What came along with the paths. */
    const queries: string[] = []
    const respond = (pathname: string) => {
        const response = new Response(`server ${pathname}`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
        return redirected.has(pathname) ? Object.defineProperty(response, 'redirected', { value: true }) : response
    }
    const answer = async (input: string | Request) => {
        const { pathname, search } = toUrl(input)
        requests.push(pathname)
        if (search !== '') queries.push(search)
        const failure = broken.get('*') ?? broken.get(pathname)
        if (failure === 'offline') throw new TypeError('offline')
        if (failure !== undefined) return new Response('broken', { status: failure })
        return pathname === '/sw-assets.json' ? Response.json({ version, assets }) : respond(pathname)
    }
    return { answer, broken, redirected, requests, queries }
}

/** Runs a service worker. `values` are put in for the names in the template. */
export const startServiceWorker = async ({ template, values, caches, server }: WorkerOptions) => {
    const listeners = new Map<string, (event: WorkerEvent) => void>()
    const self = {
        location: { origin: ORIGIN },
        clients: { claim: async () => undefined },
        skipWaiting: async () => undefined,
        addEventListener: (type: string, listener: (event: WorkerEvent) => void) => listeners.set(type, listener),
    }
    const code = Object.entries(values).reduce((text, [name, value]) => text.replaceAll(name, value), await Bun.file(template).text())
    new Function('self', 'caches', 'fetch', code)(self, caches, server.answer)

    const dispatch = async (type: string, request?: Request) => {
        const works: Promise<unknown>[] = []
        let answer: Answer | undefined
        listeners.get(type)?.({ request, waitUntil: (work) => void works.push(work), respondWith: (value) => void (answer = value) })
        await Promise.all(works)
        return answer
    }
    const open = async (path: string, mode = 'cors') => {
        const request = new Request(new URL(path, ORIGIN))
        Object.defineProperty(request, 'mode', { value: mode })
        return dispatch('fetch', request)
    }

    return {
        install: () => dispatch('install'),
        activate: () => dispatch('activate'),
        openPage: async (path: string) => (await open(path, 'navigate'))?.text(),
        openAsset: async (path: string) => (await open(path))?.text(),
        open,
    }
}
