import { getSchema, type JSONContent } from '@tiptap/core'
import { prosemirrorJSONToYDoc, yXmlFragmentToProseMirrorRootNode } from '@tiptap/y-tiptap'
import { IDBFactory } from 'fake-indexeddb'
import * as Y from 'yjs'
import { BODY_FIELD, BODY_SCHEMA_VERSION } from '@entities/memo/body/body-document'
import type { MemoBlock } from '@entities/memo/body/body.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { applyOperations } from '@entities/memo/sync/apply-operations'
import { DEFAULT_MEMO_SETTINGS, type MemoSettings, memoSettingsSchema } from '@entities/memo/settings/settings.schema'
import { listTags } from '@entities/memo/tag/tag-list'
import type { MemoOperation } from '@entities/memo/sync/operation.type'
import { BODY_SCHEMA_EXTENSIONS } from '@features/memo/body-schema/body-schema-extensions'
import { fromBase64, toBase64 } from '@shared/memo/lib/base64'
import { setUpFakeEventSource } from '@tests/support/fake-event-source'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

type FakeMemoHubOptions = {
    pages: readonly MemoPage[]
    /** The top blocks of the bodies, as the editor writes them. */
    bodies?: Readonly<Record<string, JSONContent[]>>
    blocks?: Readonly<Record<string, readonly MemoBlock[]>>
    schemaVersion?: number
}

const schema = getSchema([...BODY_SCHEMA_EXTENSIONS])

const LIST_KEYS = { mutations: 'mutations' } as const

const readText = (body: unknown) => (typeof body === 'object' && body !== null && 'text' in body && typeof body.text === 'string' ? body.text : '')

const readMutations = (body: unknown): readonly ({ id: string } & MemoOperation)[] => {
    if (typeof body !== 'object' || body === null || !(LIST_KEYS.mutations in body) || !Array.isArray(body.mutations)) return []
    return body.mutations
}

/** Plays the memo API of the hub in a browser that has nothing yet. `setOffline` cuts the connection. Call `mock.restore()` after each test. */
export const setUpFakeMemoHub = ({ pages: firstPages, bodies = {}, blocks = {}, schemaVersion = BODY_SCHEMA_VERSION }: FakeMemoHubOptions) => {
    globalThis.indexedDB = new IDBFactory()
    Object.defineProperty(navigator, 'locks', {
        configurable: true,
        value: { request: (_name: string, task: () => Promise<void>) => task() },
    })

    const documents = new Map(
        Object.entries(bodies).map(([pageId, content]) => [pageId, prosemirrorJSONToYDoc(schema, { type: 'doc', content }, BODY_FIELD)]),
    )
    const hub: { pages: ReadonlyMap<string, MemoPage>; seq: number; isOffline: boolean; refusal: string | null } = {
        pages: new Map(
            firstPages.map((page) => [page.id, documents.has(page.id) ? { ...page, documentRevision: page.documentRevision ?? 1 } : page]),
        ),
        seq: Math.max(1, ...firstPages.map(({ seq }) => seq)),
        isOffline: false,
        refusal: null,
    }
    const live = setUpFakeEventSource()
    const sent: ({ id: string } & MemoOperation)[] = []

    const carryOut = (mutation: { id: string } & MemoOperation) => {
        const { id, ...operation } = mutation
        const changed = applyOperations(hub.pages, [{ id, order: 0, changedAt: new Date().toISOString(), operation }])
        hub.seq += 1
        hub.pages = new Map([...changed].map(([pageId, page]) => [pageId, page === hub.pages.get(pageId) ? page : { ...page, seq: hub.seq }]))
        sent.push(mutation)
        return { id, status: 'applied' }
    }

    const versions: string[] = []
    const searches: unknown[] = []
    const settingsChanges: unknown[] = []
    const settings: { value: MemoSettings } = { value: DEFAULT_MEMO_SETTINGS }
    const tagChanges: unknown[] = []

    const getDocument = (pageId: string) => {
        const document = documents.get(pageId) ?? new Y.Doc()
        documents.set(pageId, document)
        return document
    }

    const addUpdate = (pageId: string, body: unknown) => {
        const page = hub.pages.get(pageId)
        if (page === undefined) return createErrorResponse(404, 'MEMO_PAGE_NOT_FOUND', pageId)
        if (hub.refusal !== null) return createErrorResponse(409, hub.refusal, pageId)
        if (typeof body !== 'object' || body === null || !('update' in body) || typeof body.update !== 'string') throw new Error('no update')
        Y.applyUpdate(getDocument(pageId), fromBase64(body.update))
        const revision = (page.documentRevision ?? 0) + 1
        hub.seq += 1
        hub.pages = new Map([...hub.pages, [pageId, { ...page, documentRevision: revision, seq: hub.seq, updatedAt: new Date().toISOString() }]])
        return createDataResponse({ revision, seq: hub.seq })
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

        if (pathname === '/api/memo/pages/query') {
            searches.push(body)
            const items = [...hub.pages.values()].flatMap((page) => {
                const text = getDocument(page.id).getXmlFragment(BODY_FIELD).toDOM().textContent ?? ''
                return page.kind === 'page' && text.includes(readText(body)) ? [{ ...page, excerpt: text }] : []
            })
            return createDataResponse({ items, nextCursor: null })
        }
        if (pathname === '/api/memo/settings') {
            settingsChanges.push(body)
            settings.value = memoSettingsSchema.parse(Object.assign({}, settings.value, body))
            return createDataResponse(settings.value)
        }
        if (pathname === '/api/memo/tags') return createDataResponse(listTags(hub.pages).map(({ name }) => ({ id: `id-${name}`, name })))
        if (pathname.startsWith('/api/memo/tags/')) {
            tagChanges.push(body)
            return createDataResponse(
                pathname.endsWith('/delete') ? { pageCount: 2, smartFolders: [] } : { id: pathname.split('/').at(-1), name: 'new' },
            )
        }

        const [, pageId = '', part] = /^\/api\/memo\/pages\/([^/]+)\/(.+)$/.exec(pathname) ?? []
        switch (part) {
            case 'blocks':
                return createDataResponse(blocks[pageId] ?? [])
            case 'document':
                return createDataResponse({
                    revision: hub.pages.get(pageId)?.documentRevision ?? 0,
                    schemaVersion,
                    update: toBase64(Y.encodeStateAsUpdate(getDocument(pageId))),
                    stateVector: toBase64(Y.encodeStateVector(getDocument(pageId))),
                })
            case 'document/updates':
                return addUpdate(pageId, body)
            case 'versions':
                versions.push(pageId)
                return createDataResponse({ id: `${versions.length}` })
            default:
                return createErrorResponse(404, 'NOT_FOUND', pathname)
        }
    })

    /** What another device writes: the hub has it and tells the tabs that are open. */
    const writeElsewhere = (pageId: string, change: (body: Y.XmlFragment) => void) => {
        const document = getDocument(pageId)
        const before = Y.encodeStateVector(document)
        change(document.getXmlFragment(BODY_FIELD))
        const update = toBase64(Y.encodeStateAsUpdate(document, before))
        addUpdate(pageId, { update })
        live.tell('document', { pageId, revision: hub.pages.get(pageId)?.documentRevision, update })
        live.tell('changed', { seq: hub.seq })
    }

    return {
        calls,
        live,
        writeElsewhere,
        sent,
        versions,
        searches,
        settingsChanges,
        tagChanges,
        getPage: (id: string) => hub.pages.get(id),
        /** The body as the editor would read it. */
        getBody: (id: string): JSONContent => yXmlFragmentToProseMirrorRootNode(getDocument(id).getXmlFragment(BODY_FIELD), schema).toJSON(),
        /** Refuses every edit with a code, until it gets `null`. */
        setRefusal: (code: string | null) => {
            hub.refusal = code
        },
        setOffline: (isOffline: boolean) => {
            hub.isOffline = isOffline
        },
    }
}
