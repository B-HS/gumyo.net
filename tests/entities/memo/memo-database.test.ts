import { afterEach, describe, expect, spyOn, test } from 'bun:test'
import { IDBFactory } from 'fake-indexeddb'
import { openIndexedMemoDatabase } from '@entities/memo/sync/indexed-memo-database'
import { DEFAULT_MEMO_SETTINGS } from '@entities/memo/settings/settings.schema'
import type { MemoDatabase } from '@entities/memo/sync/memo-database'
import { createMemoryMemoDatabase } from '@entities/memo/sync/memory-memo-database'
import type { QueuedOperation } from '@entities/memo/sync/operation.type'
import { createMemoPage } from '@tests/support/create-memo-page'
import { createMemoSource, createMemoView } from '@tests/support/create-memo-source'

const createQueued = (id: string, order: number): QueuedOperation => ({
    id,
    order,
    changedAt: '2026-12-29T03:00:00.000Z',
    operation: { type: 'page.trash', pageId: 'plan' },
})

const openInNewBrowser = () => {
    globalThis.indexedDB = new IDBFactory()
    return openIndexedMemoDatabase('memo-test')
}

afterEach(() => {
    Reflect.deleteProperty(globalThis, 'indexedDB')
})

const databases: readonly (readonly [string, () => Promise<MemoDatabase>])[] = [
    ['IndexedDB', openInNewBrowser],
    ['the memory', async () => createMemoryMemoDatabase()],
]

describe.each(databases)('a database in %s', (_, open) => {
    test('begins empty', async () => {
        const database = await open()

        expect(await database.readAll()).toEqual({ pages: [], sources: [], views: [], queue: [], cursor: null, settings: null })
        expect(await database.readProgress()).toEqual({ queue: [], cursor: null })
    })

    test('keeps what the hub has worked out for a source as long as the source is there', async () => {
        const database = await open()
        const values = new Map([['row', { score: { formula: { number: 7 } } }]])
        expect(await database.readHubValues('source')).toBeNull()
        await database.writeHubValues('source', values)
        await database.writeHubValues('other', new Map())
        expect(await database.readHubValues('source')).toEqual(values)

        await database.commitStructure({ sources: [], views: [], deletedSourceIds: ['source'], deletedViewIds: [] })
        expect(await database.readHubValues('source')).toBeNull()
        expect(await database.readHubValues('other')).toEqual(new Map())
    })

    test('keeps how databases are made, and forgets what the hub has deleted', async () => {
        const database = await open()
        const source = createMemoSource({ id: 'source', databaseId: 'tasks' })
        const views = ['first', 'second'].map((id) => createMemoView({ id, pageId: 'tasks', sourceId: 'source' }))
        await database.commitStructure({ sources: [source], views, deletedSourceIds: [], deletedViewIds: [] })
        await database.commit({
            pages: [],
            deletedPageIds: [],
            cursor: '3',
            doneIds: [],
            sources: [{ ...source, title: '일' }],
            deletedViewIds: ['first'],
        })

        const stored = await database.readAll()
        expect(stored.sources.map(({ title }) => title)).toEqual(['일'])
        expect(stored.views.map(({ id }) => id)).toEqual(['second'])
        expect(stored.cursor).toBe('3')
    })

    test('returns the waiting changes in their order', async () => {
        const database = await open()
        await database.enqueue([createQueued('b', 2)])
        await database.enqueue([createQueued('a', 3), createQueued('c', 1)])

        expect((await database.readProgress()).queue.map(({ id }) => id)).toEqual(['c', 'b', 'a'])
    })

    test('stores an answer of the hub and drops what it has answered', async () => {
        const database = await open()
        await database.enqueue([createQueued('a', 1), createQueued('b', 2)])
        await database.commit({
            pages: [createMemoPage({ id: 'old' }), createMemoPage({ id: 'plan' })],
            deletedPageIds: [],
            cursor: null,
            doneIds: [],
        })
        await database.commit({ pages: [createMemoPage({ id: 'plan', title: '계획' })], deletedPageIds: ['old'], cursor: '7', doneIds: ['a'] })

        const { pages, queue } = await database.readAll()
        expect(pages.map(({ id, title }) => [id, title])).toEqual([['plan', '계획']])
        expect(queue.map(({ id }) => id)).toEqual(['b'])
        expect((await database.readProgress()).cursor).toBe('7')
    })
})

test.each([
    ['IndexedDB', openInNewBrowser],
    ['memory', async () => createMemoryMemoDatabase()],
])('%s keeps the settings until there are new ones', async (_name, open) => {
    const database = await open()
    await database.writeSettings({ ...DEFAULT_MEMO_SETTINGS, weekStartsOn: 'monday' })
    await database.commit({ pages: [], deletedPageIds: [], cursor: '1', doneIds: [] })
    expect((await database.readAll()).settings?.weekStartsOn).toBe('monday')
    await database.commit({ pages: [], deletedPageIds: [], cursor: '2', doneIds: [], settings: DEFAULT_MEMO_SETTINGS })
    expect((await database.readAll()).settings).toEqual(DEFAULT_MEMO_SETTINGS)
})

test.each(databases)('%s keeps files and drops the oldest that the hub has', async (_name, open) => {
    const database = await open()
    const info = { kind: 'file', name: 'a.txt', mimeType: 'text/plain', sizeBytes: 1, width: null, height: null, durationMs: null } as const
    const write = (id: string, usedAt: number, isWaiting: boolean) => database.writeFile({ id, blob: new Blob([id]), info, usedAt, isWaiting }, 2)
    await write('waiting', 1, true)
    await write('old', 2, false)
    await write('new', 4, false)
    await write('newest', 5, false)

    const found = await Promise.all(['waiting', 'old', 'new', 'newest'].map(async (id) => (await database.readFile(id))?.id ?? null))
    expect(found).toEqual(['waiting', null, 'new', 'newest'])
    expect(await database.listWaitingFileIds()).toEqual(['waiting'])

    await write('waiting', 6, false)
    expect(await database.listWaitingFileIds()).toEqual([])
    await database.removeFile('newest')
    expect(await database.readFile('newest')).toBeNull()
})

test('keeps everything in IndexedDB until the user signs out', async () => {
    const database = await openInNewBrowser()
    await database.enqueue([createQueued('a', 1)])
    expect((await (await openIndexedMemoDatabase('memo-test')).readAll()).queue).toHaveLength(1)

    await database.destroy()
    expect((await (await openIndexedMemoDatabase('memo-test')).readAll()).queue).toHaveLength(0)
})

test('rejects where the browser has no IndexedDB', async () => {
    const consoleError = spyOn(console, 'error').mockImplementation(() => undefined)

    expect(openIndexedMemoDatabase('memo-test')).rejects.toBeInstanceOf(Error)
    consoleError.mockRestore()
})
