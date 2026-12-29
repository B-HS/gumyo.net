import { IDBFactory } from 'fake-indexeddb'
import type { MemoBlock } from '@entities/memo/body/body.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { applyOperations } from '@entities/memo/sync/apply-operations'
import type { MemoOperation } from '@entities/memo/sync/operation.type'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

type FakeMemoHubOptions = { pages: readonly MemoPage[]; blocks?: Readonly<Record<string, readonly MemoBlock[]>> }

const LIST_KEYS = { mutations: 'mutations' } as const

const readMutations = (body: unknown): readonly ({ id: string } & MemoOperation)[] => {
    if (typeof body !== 'object' || body === null || !(LIST_KEYS.mutations in body) || !Array.isArray(body.mutations)) return []
    return body.mutations
}

/** Plays the memo API of the hub in a browser that has nothing yet. `setOffline` cuts the connection. Call `mock.restore()` after each test. */
export const setUpFakeMemoHub = ({ pages: firstPages, blocks = {} }: FakeMemoHubOptions) => {
    globalThis.indexedDB = new IDBFactory()
    Object.defineProperty(navigator, 'locks', {
        configurable: true,
        value: { request: (_name: string, task: () => Promise<void>) => task() },
    })

    const hub: { pages: ReadonlyMap<string, MemoPage>; seq: number; isOffline: boolean } = {
        pages: new Map(firstPages.map((page) => [page.id, page])),
        seq: Math.max(1, ...firstPages.map(({ seq }) => seq)),
        isOffline: false,
    }
    const sent: ({ id: string } & MemoOperation)[] = []

    const carryOut = (mutation: { id: string } & MemoOperation) => {
        const { id, ...operation } = mutation
        const changed = applyOperations(hub.pages, [{ id, order: 0, changedAt: new Date().toISOString(), operation }])
        hub.seq += 1
        hub.pages = new Map([...changed].map(([pageId, page]) => [pageId, page === hub.pages.get(pageId) ? page : { ...page, seq: hub.seq }]))
        sent.push(mutation)
        return { id, status: 'applied' }
    }

    const calls = stubHub(({ path, body }) => {
        if (hub.isOffline) throw new TypeError('Failed to fetch')

        const { pathname, searchParams } = new URL(path, window.location.origin)
        const listed = [...hub.pages.values()]
        if (pathname === '/api/memo/bootstrap')
            return createDataResponse({ folders: listed.filter(({ kind }) => kind === 'folder'), recentPages: listed.slice(0, 1) })
        if (pathname === '/api/memo/changes') {
            const cursor = Number(searchParams.get('cursor') ?? 0)
            return createDataResponse({ pages: listed.filter(({ seq }) => seq > cursor), deleted: [], nextCursor: `${hub.seq}`, hasMore: false })
        }
        if (pathname === '/api/memo/mutations') return createDataResponse({ seq: hub.seq, results: readMutations(body).map(carryOut) })

        const pageId = /^\/api\/memo\/pages\/([^/]+)\/blocks$/.exec(pathname)?.[1]
        return pageId === undefined ? createErrorResponse(404, 'NOT_FOUND', pathname) : createDataResponse(blocks[pageId] ?? [])
    })

    return {
        calls,
        sent,
        getPage: (id: string) => hub.pages.get(id),
        setOffline: (isOffline: boolean) => {
            hub.isOffline = isOffline
        },
    }
}
