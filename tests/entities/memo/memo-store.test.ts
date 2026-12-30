import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import type { BodyApi } from '@entities/memo/body/body.api'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { DEFAULT_MEMO_SETTINGS } from '@entities/memo/settings/settings.schema'
import type { MemoApi } from '@entities/memo/sync/memo.api'
import { createMemoStore, type MemoStoreHandlers, type MemoStoreOptions } from '@entities/memo/sync/memo-store'
import { createMemoryMemoDatabase } from '@entities/memo/sync/memory-memo-database'
import type { QueuedOperation } from '@entities/memo/sync/operation.type'
import { ApiError } from '@shared/api/api-error'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createFakeVaultApi } from '@tests/support/fake-vault-api'

type Changes = Awaited<ReturnType<MemoApi['readChanges']>>

const NOTES = createMemoFolder({ id: 'notes', systemName: 'notes' })
const PLAN = createMemoPage({ id: 'plan', parentId: 'notes', title: '계획' })
const RETRY_MS = 5
const EMPTY_UPDATE = new Uint8Array([0, 0])

const createChanges = (changes: Partial<Changes> = {}): Changes => ({
    pages: [],
    values: {},
    sources: [],
    views: [],
    deleted: [],
    received: [],
    leftSpaceIds: [],
    nextCursor: '1',
    hasMore: false,
    ...changes,
})

const stops: (() => void)[] = []

beforeEach(() => {
    spyOn(console, 'error').mockImplementation(() => undefined)
})

afterEach(() => {
    stops.splice(0).forEach((stop) => stop())
    mock.restore()
})

const setUp = ({
    pages = [NOTES, PLAN],
    database = createMemoryMemoDatabase(),
    ...options
}: Partial<MemoStoreOptions> & {
    pages?: MemoPage[]
    database?: ReturnType<typeof createMemoryMemoDatabase>
} = {}) => {
    const api = {
        readOverview: mock<MemoApi['readOverview']>(async () => ({ folders: [NOTES], recentPages: [] })),
        readChanges: mock<MemoApi['readChanges']>(async (cursor) => createChanges(cursor === null ? { pages } : { nextCursor: cursor })),
        changeSettings: mock<MemoApi['changeSettings']>(async (changes) => ({ ...DEFAULT_MEMO_SETTINGS, ...changes })),
        send: mock<MemoApi['send']>(async (queue) => queue.map(({ id }) => ({ id, status: 'applied' as const }))),
    }
    const wake: { call: () => void } = { call: () => undefined }
    const live: { tell: (seq: number) => void } = { tell: () => undefined }
    const onRefused = mock<MemoStoreHandlers['onRefused']>()
    const onSignedOut = mock<MemoStoreHandlers['onSignedOut']>()
    const notify = mock()
    const bodyApi: BodyApi = {
        read: mock<BodyApi['read']>(async () => ({ revision: 0, schemaVersion: 1, update: EMPTY_UPDATE, stateVector: new Uint8Array([0]) })),
        add: mock<BodyApi['add']>(async () => ({ revision: 1, seq: 0 })),
        leaveVersion: mock<BodyApi['leaveVersion']>(async () => null),
    }
    const store = createMemoStore({
        userId: 'user-1',
        api,
        bodyApi,
        fileApi: { read: mock(), readContent: mock(), send: mock() },
        vaultApi: createFakeVaultApi().api,
        sendFilesExclusively: (task) => task(),
        openDatabase: async () => database,
        importJobs: { read: async () => null, write: mock(), writeProgress: mock(), clear: mock(async () => undefined) },
        startImport: () => () => undefined,
        holdImport: async () => null,
        runExclusively: (task) => task(),
        tabs: { notify, listen: () => () => undefined },
        watch: ({ onWake }) => {
            wake.call = onWake
            return () => undefined
        },
        connectLive: (_pageIds, { onEvent }) => {
            live.tell = (seq) => onEvent({ type: 'changed', seq })
            return () => undefined
        },
        sendPresence: mock(async () => 0),
        retryDelaysMs: [RETRY_MS],
        newsDelayMs: RETRY_MS,
        ...options,
    })
    const waitFor = (isDone: (state: ReturnType<typeof store.getState>) => boolean) =>
        new Promise<void>((resolve) => {
            const check = () => {
                if (!isDone(store.getState())) return
                unsubscribe()
                resolve()
            }
            const unsubscribe = store.subscribe(check)
            check()
        })
    const start = () => stops.push(store.start({ onRefused, onSignedOut }))
    const begin = async () => {
        start()
        await waitFor(({ pages: shown }) => shown.has('plan'))
        await store.sync()
    }

    return { api, store, database, notify, onRefused, onSignedOut, waitFor, start, begin, wake, live }
}

const getTitles = (queue: readonly QueuedOperation[]) =>
    queue.map(({ operation }) => (operation.type === 'page.update' ? operation.changes.title : operation.type))

describe('the first read', () => {
    test('shows the folders at once and then everything', async () => {
        const { api, store, start, waitFor } = setUp()
        const seen: number[] = []
        store.subscribe(() => seen.push(store.getState().pages.size))
        start()
        await waitFor(({ pages }) => pages.size === 2)

        expect(seen).toContain(1)
        expect(store.getState().status).toBe('ready')
        expect(api.readChanges.mock.calls[0]).toEqual([null])
    })

    test('begins again when it was cut off, and forgets what the hub no longer has', async () => {
        const database = createMemoryMemoDatabase()
        await database.commit({ pages: [createMemoPage({ id: 'old' })], deletedPageIds: [], cursor: null, doneIds: [] })
        const { store, begin } = setUp({ database })
        await begin()

        expect([...store.getState().pages.keys()].toSorted()).toEqual(['notes', 'plan'])
        expect((await database.readProgress()).cursor).toBe('1')
    })

    test('reads page after page and keeps the cursor only at the end', async () => {
        const { api, database, store, begin } = setUp()
        api.readChanges.mockImplementationOnce(async () => createChanges({ pages: [NOTES], nextCursor: '1', hasMore: true }))
        api.readChanges.mockImplementationOnce(async () => {
            expect((await database.readProgress()).cursor).toBeNull()
            return createChanges({ pages: [PLAN], nextCursor: '2' })
        })
        await begin()

        expect(store.getState().pages.size).toBe(2)
        expect((await database.readProgress()).cursor).toBe('2')
    })

    test('says that it failed when there is nothing to show', async () => {
        const { api, store, start, waitFor } = setUp()
        api.readOverview.mockImplementationOnce(async () => {
            throw new ApiError('NETWORK')
        })
        start()

        await waitFor(({ status }) => status === 'failed')
        expect(store.getState().connection).toBe('offline')
        await waitFor(({ status, connection }) => status === 'ready' && connection === 'online')
    })
})

describe('a change', () => {
    test('shows at once and goes to the hub', async () => {
        const { api, store, begin } = setUp()
        await begin()
        store.change({ type: 'page.update', pageId: 'plan', changes: { title: '새 계획' } })

        expect(store.getState().pages.get('plan')?.title).toBe('새 계획')
        expect(store.getState().waitingCount).toBe(1)

        api.readChanges.mockImplementationOnce(async () => createChanges({ pages: [{ ...PLAN, title: '새 계획', seq: 2 }], nextCursor: '2' }))
        await Bun.sleep(0)
        await store.sync()
        expect(store.getState().waitingCount).toBe(0)
        expect(store.getState().pages.get('plan')).toMatchObject({ title: '새 계획', seq: 2 })
    })

    test('stays on the device while the hub cannot be reached, and is sent later in the same order', async () => {
        const { api, database, store, begin, waitFor } = setUp()
        await begin()
        api.send.mockImplementationOnce(async () => {
            throw new ApiError('NETWORK')
        })
        store.change({ type: 'page.update', pageId: 'plan', changes: { title: '하나' } })
        store.change({ type: 'page.update', pageId: 'plan', changes: { title: '둘' } })

        await waitFor(({ connection }) => connection === 'offline')
        expect(store.getState().pages.get('plan')?.title).toBe('둘')
        expect(getTitles((await database.readProgress()).queue)).toEqual(['하나', '둘'])

        await waitFor(({ waitingCount }) => waitingCount === 0)
        expect(getTitles(api.send.mock.calls.at(-1)?.[0] ?? [])).toEqual(['하나', '둘'])
    })

    test('stays on the device while the hub does not let the account in', async () => {
        const { api, store, begin, onRefused, waitFor } = setUp()
        await begin()
        api.send.mockImplementationOnce(async () => {
            throw new ApiError('FORBIDDEN')
        })
        store.change({ type: 'page.update', pageId: 'plan', changes: { title: '남는 제목' } })

        await waitFor(({ connection }) => connection === 'unavailable')
        expect(store.getState()).toMatchObject({ waitingCount: 1 })
        await waitFor(({ waitingCount }) => waitingCount === 0)
        expect(getTitles(api.send.mock.calls.at(-1)?.[0] ?? [])).toEqual(['남는 제목'])
        expect(onRefused).not.toHaveBeenCalled()
    })

    test('is taken back when the hub refuses it', async () => {
        const { api, store, begin, onRefused, waitFor } = setUp()
        await begin()
        api.send.mockImplementationOnce(async (queue) =>
            queue.map(({ id }) => ({ id, status: 'rejected' as const, error: { code: 'MEMO_SYSTEM_FOLDER' } })),
        )
        store.change({ type: 'page.trash', pageId: 'notes' })
        await waitFor(({ waitingCount }) => waitingCount === 0)
        await store.sync()

        expect(store.getState().pages.get('notes')?.trashedAt).toBeNull()
        expect(onRefused.mock.calls).toEqual([[['MEMO_SYSTEM_FOLDER']]])
    })

    test('does not hold up the others when the hub cannot read it', async () => {
        const { api, store, begin, onRefused, waitFor } = setUp()
        await begin()
        const isBroken = ({ operation }: QueuedOperation) => operation.type === 'page.update' && operation.changes.title === '깨진 것'
        api.send.mockImplementation(async (queue) => {
            if (queue.some(isBroken)) throw new ApiError('VALIDATION_ERROR')
            return queue.map(({ id }) => ({ id, status: 'applied' as const }))
        })
        store.change(
            { type: 'page.update', pageId: 'plan', changes: { title: '하나' } },
            { type: 'page.update', pageId: 'plan', changes: { title: '깨진 것' } },
            { type: 'page.update', pageId: 'plan', changes: { title: '셋' } },
        )
        await waitFor(({ waitingCount }) => waitingCount === 0)
        await store.sync()

        expect(onRefused.mock.calls).toEqual([[['VALIDATION_ERROR']]])
        expect(api.send.mock.calls.filter(([queue]) => !queue.some(isBroken)).flatMap(([queue]) => getTitles(queue))).toEqual(['하나', '셋'])
    })

    test('is kept when it was made while an answer was on its way', async () => {
        const { api, store, begin } = setUp()
        await begin()
        api.readChanges.mockImplementationOnce(async () => {
            store.change({ type: 'page.update', pageId: 'plan', changes: { title: '방금 고침' } })
            return createChanges({ pages: [{ ...PLAN, title: '다른 기기', seq: 5 }], nextCursor: '5' })
        })
        api.send.mockImplementation(() => new Promise(() => undefined))
        const isShown = new Promise<void>((resolve) => store.subscribe(() => store.getState().pages.get('plan')?.seq === 5 && resolve()))
        void store.sync()
        await isShown

        expect(store.getState().pages.get('plan')?.title).toBe('방금 고침')
    })

    test('is sent although this device could not store it', async () => {
        const database = createMemoryMemoDatabase()
        const { api, store, begin, waitFor } = setUp({
            database: {
                ...database,
                enqueue: async () => {
                    throw new Error('quota')
                },
            },
        })
        await begin()
        store.change({ type: 'page.trash', pageId: 'plan' })
        await waitFor(({ waitingCount }) => waitingCount === 0)

        expect(getTitles(api.send.mock.calls.flatMap(([queue]) => [...queue]))).toEqual(['page.trash'])
    })
})

describe('staying in step', () => {
    test('reads everything again when the hub no longer knows the cursor', async () => {
        const { api, store, begin } = setUp()
        await begin()
        api.readChanges.mockImplementationOnce(async () => {
            throw new ApiError('MEMO_CURSOR_EXPIRED', undefined, { status: 410 })
        })
        api.readChanges.mockImplementationOnce(async () => createChanges({ pages: [NOTES], nextCursor: '9' }))
        await store.sync()

        expect([...store.getState().pages.keys()]).toEqual(['notes'])
    })

    test('does not take an older answer for a newer page', async () => {
        const { api, store, begin } = setUp({ pages: [NOTES, { ...PLAN, seq: 8 }] })
        await begin()
        api.readChanges.mockImplementationOnce(async () => createChanges({ pages: [{ ...PLAN, title: '옛것', seq: 7 }] }))
        await store.sync()

        expect(store.getState().pages.get('plan')?.title).toBe('계획')
    })

    test('looks for something new when the user returns, and tells the other tabs only then', async () => {
        const { api, begin, wake, notify, store } = setUp()
        await begin()
        notify.mockClear()
        await store.sync()
        expect(notify).not.toHaveBeenCalled()

        api.readChanges.mockImplementationOnce(async () => createChanges({ pages: [{ ...PLAN, title: '다른 기기', seq: 2 }], nextCursor: '2' }))
        wake.call()
        await store.sync()
        expect(store.getState().pages.get('plan')?.title).toBe('다른 기기')
        expect(notify).toHaveBeenCalled()
    })

    test('tells when the session has ended and does not try again', async () => {
        const { api, begin, onSignedOut, store } = setUp()
        await begin()
        api.readChanges.mockImplementation(async () => {
            throw new ApiError('UNAUTHORIZED')
        })
        await store.sync()
        const count = api.readChanges.mock.calls.length
        await Bun.sleep(RETRY_MS * 4)

        expect(onSignedOut).toHaveBeenCalledTimes(1)
        expect(api.readChanges.mock.calls.length).toBe(count)
    })
})

test('forgets everything at the sign-out', async () => {
    const { database, store, begin } = setUp()
    await begin()
    await store.forget()

    expect((await database.readAll()).pages).toEqual([])
})

describe('when the hub tells of a change', () => {
    const rest = () => Bun.sleep(RETRY_MS * 4)

    test('reads it, once for several that come together', async () => {
        const { api, store, begin, live } = setUp()
        await begin()
        const readCount = api.readChanges.mock.calls.length
        api.readChanges.mockImplementationOnce(async () => createChanges({ pages: [{ ...PLAN, title: '바뀐 계획', seq: 9 }], nextCursor: '2' }))
        live.tell(8)
        live.tell(9)
        await rest()
        expect(store.getState().pages.get('plan')?.title).toBe('바뀐 계획')
        expect(api.readChanges).toHaveBeenCalledTimes(readCount + 1)
    })

    test('asks for nothing that is already here, also when only a deletion raised the number', async () => {
        const { api, begin, live } = setUp()
        await begin()
        const readCount = api.readChanges.mock.calls.length
        live.tell(PLAN.seq)
        await rest()
        expect(api.readChanges).toHaveBeenCalledTimes(readCount)

        live.tell(9)
        await rest()
        live.tell(9)
        await rest()
        expect(api.readChanges).toHaveBeenCalledTimes(readCount + 1)
    })
})

describe('settings', () => {
    test('come with the changes and are on this device the next time', async () => {
        const database = createMemoryMemoDatabase()
        const { api, start, waitFor } = setUp({ database })
        api.readChanges.mockImplementationOnce(async () =>
            createChanges({ pages: [NOTES], settings: { ...DEFAULT_MEMO_SETTINGS, defaultSort: 'title' } }),
        )
        start()
        await waitFor(({ settings }) => settings.defaultSort === 'title')
        expect((await database.readAll()).settings?.defaultSort).toBe('title')
    })

    test('change at once, and go back when the hub cannot be reached', async () => {
        const { api, store, start, waitFor } = setUp()
        start()
        await waitFor(({ isComplete }) => isComplete)
        await store.changeSettings({ weekStartsOn: 'monday' })
        expect(store.getState().settings.weekStartsOn).toBe('monday')

        api.changeSettings.mockImplementationOnce(async () => {
            throw new ApiError('NETWORK', 'offline')
        })
        const failed = store.changeSettings({ defaultSort: 'title' })
        expect(store.getState().settings.defaultSort).toBe('title')
        expect(failed).rejects.toBeInstanceOf(ApiError)
        await failed.catch(() => undefined)
        expect(store.getState().settings).toMatchObject({ defaultSort: 'editedAt', weekStartsOn: 'monday' })
    })
})
