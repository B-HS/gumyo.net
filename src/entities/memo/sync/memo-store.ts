import { listPartsOf, takeReceived } from '@entities/memo/access/take-received'
import type { BodyApi } from '@entities/memo/body/body.api'
import { EMPTY_CALENDAR, type StoredCalendar } from '@entities/memo/calendar/stored-calendar'
import type { MemoSourceMap, MemoViewMap } from '@entities/memo/database/database-parts'
import type { HubValues } from '@entities/memo/database/made-values'
import type { FileApi } from '@entities/memo/file/file.api'
import type { MemoFileKind } from '@entities/memo/file/file.schema'
import type { ConnectLive, LiveEvent } from '@entities/memo/live/live.type'
import { createLiveListener, type LiveDelays } from '@entities/memo/live/live-listener'
import { createPresence, type PresenceDelays } from '@entities/memo/live/presence'
import type { SendPresence } from '@entities/memo/live/presence.api'
import { listKeptPageIds } from '@entities/memo/page/page-list'
import { isOwn, type MemoPageMap } from '@entities/memo/page/page-tree'
import { type PageState, pageStateApi } from '@entities/memo/page/page-state.api'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { DEFAULT_MEMO_SETTINGS, type MemoSettings } from '@entities/memo/settings/settings.schema'
import { applyOperations, applyViewOperations } from '@entities/memo/sync/apply-operations'
import { type BodyDraft, type BodyStoreDelays, createBodyStore } from '@entities/memo/sync/body-store'
import { createFileStore, type FileStoreDelays } from '@entities/memo/sync/file-store'
import { isRefusedEdit } from '@entities/memo/sync/is-refused-edit'
import { createLockedBodyStore } from '@entities/memo/sync/locked-body-store'
import { type MemoCommit, type MemoDatabase, type MemoStructure, sortQueue } from '@entities/memo/sync/memo-database'
import type { MemoApi, MemoOutcome } from '@entities/memo/sync/memo.api'
import type { MemoOperation, QueuedOperation } from '@entities/memo/sync/operation.type'
import { createImportStore } from '@entities/memo/transfer/create-import-store'
import type { ImportJobDatabase } from '@entities/memo/transfer/import-job-database'
import type { StartImport } from '@entities/memo/transfer/start-import'
import { createVault, INITIAL_VAULT, type VaultState } from '@entities/memo/vault/create-vault'
import type { VaultApi } from '@entities/memo/vault/vault.api'
import { type ApiError, isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'

export type MemoState = {
    /** `failed` means that the hub gave nothing and this device has nothing either. */
    status: 'loading' | 'ready' | 'failed'
    /** Whether every page is here. Before that, one that is missing may still come. */
    isComplete: boolean
    /** With the changes that the hub does not have yet. */
    pages: MemoPageMap
    /** How the databases are made. Only the hub changes this. */
    sources: MemoSourceMap
    views: MemoViewMap
    settings: MemoSettings
    /** The keys of the locked memos, and which of them are open in this tab. */
    vault: VaultState
    waitingCount: number
    connection: 'online' | 'offline' | 'unavailable'
    /** The hub takes longer than usual. */
    isSlow: boolean
}

/** What a tab tells the others: that something new is stored, or what was written into a body. */
export type TabMessage = { type: 'stored' } | { type: 'edit'; pageId: string; update: Uint8Array }

export type MemoStoreOptions = {
    /** Whose memos they are. What is changed here is by them until the hub answers. */
    userId: string
    api: MemoApi
    bodyApi: BodyApi
    fileApi: FileApi
    vaultApi: VaultApi
    openDatabase: () => Promise<MemoDatabase>
    /** The memos and folders that the user wants on this device. */
    readChosenIds?: () => readonly string[]
    /** Keeps the files of an import until all of them are at the hub. */
    importJobs: ImportJobDatabase
    startImport: StartImport
    /** Resolves to `null` while another tab imports something, and otherwise to what lets the others do so again. */
    holdImport: () => Promise<(() => void) | null>
    /** Runs one task at a time among all tabs of the user. */
    runExclusively: (task: () => Promise<void>) => Promise<void>
    /** The same for sending files, which takes long and holds nothing else back. */
    sendFilesExclusively: (task: () => Promise<void>) => Promise<void>
    /** Other tabs of the user. */
    tabs: { notify: (message: TabMessage) => void; listen: (onMessage: (message: TabMessage) => void) => () => void }
    /** `onWake` is for when the hub may have something new, as when the user returns to the page, and `onHide` for when the user leaves it. */
    watch: (handlers: { onWake: () => void; onHide: () => void }) => () => void
    connectLive: ConnectLive
    sendPresence: SendPresence
    liveDelaysMs?: LiveDelays
    retryDelaysMs?: readonly number[]
    bodyDelaysMs?: BodyStoreDelays
    fileDelaysMs?: FileStoreDelays
    newsDelayMs?: number
    presenceDelaysMs?: PresenceDelays
}

export type MemoStoreHandlers = {
    /** Gets the codes of the changes that the hub did not carry out. They are taken back. */
    onRefused: (codes: readonly string[]) => void
    onSignedOut: () => void
}

const BATCH_SIZE = 100
const DEFAULT_RETRY_DELAYS_MS = [5_000, 15_000, 30_000, 60_000]
const DEFAULT_BODY_DELAYS_MS: BodyStoreDelays = { send: 1000, sendAtMost: 5000, settle: 6000, version: 120_000, keep: 1000 }
const DEFAULT_FILE_DELAYS_MS: FileStoreDelays = { retry: DEFAULT_RETRY_DELAYS_MS, arrival: [5_000, 20_000, 60_000], close: 30_000 }
const DEFAULT_LIVE_DELAYS_MS: LiveDelays = { change: 800, pause: 30_000, retry: [3_000, 15_000, 30_000, 60_000] }
const DEFAULT_PRESENCE_DELAYS_MS: PresenceDelays = { move: 1000, beat: 15_000, expire: 35_000 }
/** After the hub told of a change. What this tab has sent itself is answered by then. */
const NEWS_DELAY_MS = 1500
/** While the user writes, every edit of theirs is a change too. */
const NEWS_WRITING_DELAY_MS = 30_000
const SLOW_MS = 2000
const KEPT_COUNT = 200
const MS_PER_SECOND = 1000
const CURSOR_EXPIRED_CODE = 'MEMO_CURSOR_EXPIRED'

/**
 * The hub answers each operation on its own, so a 403 for all of them is about the account.
 * They stay until the account is let in again, because a refused operation is forgotten.
 */
const isRefusedOperation = (error: ApiError) => isRefusedEdit(error) && error.status !== HTTP_STATUS.FORBIDDEN

export const INITIAL_MEMO_STATE: MemoState = {
    status: 'loading',
    isComplete: false,
    pages: new Map(),
    sources: new Map(),
    views: new Map(),
    settings: DEFAULT_MEMO_SETTINGS,
    vault: INITIAL_VAULT,
    waitingCount: 0,
    connection: 'online',
    isSlow: false,
}

/** `everything` also reads what is new. `bodies` only sends what was written, because that happens every few seconds while the user writes. */
type SyncScope = 'bodies' | 'everything'

type ThreadListener = (event: Extract<LiveEvent, { type: 'thread' }>) => void
type ConnectionListener = (event: Extract<LiveEvent, { type: 'calendar' | 'connected' }>) => void

const applyDrafts = (pages: MemoPageMap, drafts: ReadonlyMap<string, BodyDraft>, userId: string): MemoPageMap => {
    const drafted = [...drafts].flatMap(([pageId, { changedAt, snippet, tags }]) => {
        const page = pages.get(pageId)
        if (page === undefined) return []
        const shownTags = isOwn(page) ? (tags ?? page.tags) : page.tags
        const edit = changedAt > page.updatedAt ? { updatedAt: changedAt, updatedBy: userId } : {}
        return [{ ...page, snippet, tags: shownTags, ...edit }]
    })
    return drafted.length === 0 ? pages : new Map([...pages, ...drafted.map((page) => [page.id, page] as const)])
}

const toMap = <Item extends { id: string }>(items: readonly Item[]): ReadonlyMap<string, Item> => new Map(items.map((item) => [item.id, item]))

const toPageMap = (pages: readonly MemoPage[]): MemoPageMap => toMap(pages)

/**
 * Keeps the memos of one user. What is changed shows at once, is stored on this device and goes to the hub as soon as it can be reached.
 * The pages of the hub and the waiting changes are kept apart, so that an answer never takes back what the user has done in the meantime.
 */
export const createMemoStore = ({
    userId,
    api,
    bodyApi,
    fileApi,
    vaultApi,
    openDatabase,
    readChosenIds = () => [],
    importJobs,
    startImport,
    holdImport,
    runExclusively,
    sendFilesExclusively,
    tabs,
    watch,
    connectLive,
    sendPresence,
    liveDelaysMs = DEFAULT_LIVE_DELAYS_MS,
    retryDelaysMs = DEFAULT_RETRY_DELAYS_MS,
    bodyDelaysMs = DEFAULT_BODY_DELAYS_MS,
    fileDelaysMs = DEFAULT_FILE_DELAYS_MS,
    newsDelayMs = NEWS_DELAY_MS,
    presenceDelaysMs = DEFAULT_PRESENCE_DELAYS_MS,
}: MemoStoreOptions) => {
    const listeners = new Set<() => void>()
    const notificationListeners = new Set<() => void>()
    const threadListeners = new Set<ThreadListener>()
    const connectionListeners = new Set<ConnectionListener>()
    const clientId = crypto.randomUUID()
    const unstoredIds = new Set<string>()
    const store: {
        state: MemoState
        confirmed: MemoPageMap
        sources: MemoSourceMap
        views: MemoViewMap
        queue: readonly QueuedOperation[]
        lastOrder: number
        database: Promise<MemoDatabase> | null
        storing: Promise<unknown>
        syncing: Promise<void> | null
        neededScope: SyncScope | null
        handlers: MemoStoreHandlers | null
        failureCount: number
        retryTimer: ReturnType<typeof setTimeout> | undefined
        /** The number of the last change that the hub told of, and of the last one that is here. */
        heardSeq: number
        knownSeq: number
        /** The hub told of a change in the space of somebody else, whose numbers are not those of the user. */
        hasSharedNews: boolean
        newsTimer: ReturnType<typeof setTimeout> | undefined
        isHidden: boolean
    } = {
        state: INITIAL_MEMO_STATE,
        confirmed: new Map(),
        sources: new Map(),
        views: new Map(),
        queue: [],
        lastOrder: 0,
        database: null,
        storing: Promise.resolve(),
        syncing: null,
        neededScope: null,
        handlers: null,
        failureCount: 0,
        retryTimer: undefined,
        heardSeq: 0,
        knownSeq: 0,
        hasSharedNews: false,
        newsTimer: undefined,
        isHidden: false,
    }

    const show = (changes: Partial<Pick<MemoState, 'status' | 'isComplete' | 'connection' | 'isSlow' | 'settings'>> = {}) => {
        store.state = {
            ...store.state,
            ...changes,
            pages: applyDrafts(
                applyOperations(store.confirmed, store.queue, store.sources, userId),
                new Map([...openBodies.getDrafts(), ...lockedBodies.getDrafts()]),
                userId,
            ),
            sources: store.sources,
            views: applyViewOperations(store.views, store.queue),
            vault: vault.getState(),
            waitingCount: store.queue.length + openBodies.getWaitingCount() + lockedBodies.getWaitingCount() + files.getWaitingCount(),
        }
        listeners.forEach((listener) => listener())
    }

    /** Runs one after the other, so that no read overwrites what was changed while it ran. */
    const withDatabase = <Result>(task: (database: MemoDatabase) => Promise<Result>) => {
        const run = async () => {
            store.database ??= openDatabase()
            return task(await store.database)
        }
        const result = store.storing.then(run, run)
        store.storing = result
        return result
    }

    const isOfOthers = (pageId: string) => (store.state.pages.get(pageId)?.share ?? null) !== null

    /** The files of the user need no place. */
    const getPlaceOfFiles = (pageId: string) => (isOfOthers(pageId) ? pageId : undefined)

    const learnSentSeq = (seq: number, pageId: string) => {
        if (seq === store.knownSeq + 1 && !isOfOthers(pageId)) store.knownSeq = seq
    }

    const isLocked = (pageId: string) => (store.confirmed.get(pageId)?.encryption ?? null) !== null

    const openBodies = createBodyStore({
        api: bodyApi,
        withDatabase,
        delays: bodyDelaysMs,
        getRevision: (pageId) => store.confirmed.get(pageId)?.documentRevision ?? 0,
        isLocked,
        sync: (scope) => sync(scope),
        tellTabs: (pageId, update) => tabs.notify({ type: 'edit', pageId, update }),
        onDraftsChange: () => show(),
        onOpenChange: (pageIds) => live.setPages(pageIds),
        onSent: learnSentSeq,
        onRefused: (codes) => store.handlers?.onRefused(codes),
    })

    const files = createFileStore({
        api: fileApi,
        withDatabase,
        runExclusively: sendFilesExclusively,
        delays: fileDelaysMs,
        onWaitingChange: () => show(),
        onSent: () => tabs.notify({ type: 'stored' }),
        onSignedOut: () => store.handlers?.onSignedOut(),
    })

    const vault = createVault({
        api: vaultApi,
        readStored: () => withDatabase((database) => database.readVault()),
        writeStored: (keys) => withDatabase((database) => database.writeVault(keys)),
        onChange: () => show(),
    })

    const lockedBodies = createLockedBodyStore({
        api: vaultApi,
        bodyApi,
        fileApi,
        vault,
        files,
        withDatabase,
        sendDelay: bodyDelaysMs.send,
        getPage: (pageId) => {
            const page = store.confirmed.get(pageId)
            return page === undefined || page.encryption === null ? null : { revision: page.documentRevision ?? 0, encryption: page.encryption }
        },
        sync: (scope) => sync(scope),
        tellTabs: (pageId, update) => tabs.notify({ type: 'edit', pageId, update }),
        onDraftsChange: () => show(),
        onSent: learnSentSeq,
    })

    const getBodies = (pageId: string) => (isLocked(pageId) ? lockedBodies : openBodies)

    const hasNews = () => store.hasSharedNews || store.heardSeq > store.knownSeq

    const readNewsSoon = () => {
        if (store.newsTimer !== undefined || !hasNews()) return
        store.newsTimer = setTimeout(
            () => {
                store.newsTimer = undefined
                if (hasNews()) void sync()
            },
            openBodies.isWriting() ? NEWS_WRITING_DELAY_MS : newsDelayMs,
        )
    }

    const live = createLiveListener({
        connect: (pageIds, handlers) => connectLive(pageIds, handlers, clientId),
        delays: liveDelaysMs,
        onConnect: (pageIds) => presence.handleConnect(pageIds),
        onEvent: (event) => {
            if (event.type === 'presence') {
                presence.hear(event)
                return
            }
            if (event.type === 'document') {
                if (!isLocked(event.pageId)) void openBodies.receiveLive(event)
                return
            }
            if (event.type === 'notification') {
                notificationListeners.forEach((listener) => listener())
                return
            }
            if (event.type === 'calendar' || event.type === 'connected') {
                connectionListeners.forEach((listener) => listener(event))
                return
            }
            if (event.type === 'thread') {
                threadListeners.forEach((listener) => listener(event))
                return
            }
            if (event.type === 'shared') store.hasSharedNews = true
            else store.heardSeq = Math.max(store.heardSeq, event.seq)
            readNewsSoon()
        },
        onLost: () => void sync(),
    })

    const presence = createPresence({ clientId, send: sendPresence, delays: presenceDelaysMs, isHearing: live.isHearing })

    const learnSeqs = (pages: readonly MemoPage[]) => {
        store.knownSeq = pages.filter(isOwn).reduce((last, { seq }) => Math.max(last, seq), store.knownSeq)
    }

    const readStored = () =>
        withDatabase(async (database) => {
            const { pages, sources, views, queue, cursor, settings } = await database.readAll()
            store.confirmed = toPageMap(pages)
            store.sources = toMap(sources)
            store.views = toMap(views)
            if (cursor !== null) learnSeqs(pages)
            store.queue = sortQueue([...queue, ...store.queue.filter(({ id }) => unstoredIds.has(id))])
            if (settings !== null) show({ settings })
            show(pages.length > 0 ? { status: 'ready', isComplete: cursor !== null } : {})
        })

    const holdStructure = ({ sources = [], views = [], deletedSourceIds = [], deletedViewIds = [] }: Partial<MemoStructure>) => {
        if (sources.length + deletedSourceIds.length > 0)
            store.sources = new Map([...store.sources, ...toMap(sources)].filter(([id]) => !deletedSourceIds.includes(id)))
        if (views.length + deletedViewIds.length > 0)
            store.views = new Map([...store.views, ...toMap(views)].filter(([id]) => !deletedViewIds.includes(id)))
    }

    /** Takes what the hub has answered to a change of a database. What this has done to the rows follows with the next sync, which nobody waits for. */
    const receiveStructure = async (structure: Partial<MemoStructure>) => {
        const received = { sources: [], views: [], deletedSourceIds: [], deletedViewIds: [], ...structure }
        holdStructure(received)
        show()
        try {
            await withDatabase((database) => database.commitStructure(received))
            tabs.notify({ type: 'stored' })
        } catch (error) {
            console.error('[memo] 데이터베이스의 구조를 기기에 저장하지 못했다', error)
        }
        void sync()
    }

    /** Tells the hub what a page is for the user alone. The hub does not send that around, so this device notes it itself. */
    const savePageState = async (pageId: string, state: PageState) => {
        await pageStateApi.save(pageId, state)
        const page = store.confirmed.get(pageId)
        if (page === undefined) return
        const seenAt = Math.max(Date.now(), Date.parse(page.updatedAt))
        const noted = 'notify' in state ? { ...page, notify: state.notify } : { ...page, visitedAt: new Date(seenAt).toISOString() }
        store.confirmed = new Map([...store.confirmed, [pageId, noted]])
        show()
        try {
            await withDatabase((database) => database.writePage(noted))
            tabs.notify({ type: 'stored' })
        } catch (error) {
            console.error('[memo] 메모의 상태를 기기에 저장하지 못했다', error)
        }
    }

    const storeAnswer = async (commit: MemoCommit) => {
        try {
            await withDatabase((database) => database.commit(commit))
        } catch (error) {
            console.error('[memo] 받은 메모를 기기에 저장하지 못했다', error)
        }
        if (commit.pages.length > 0 || commit.deletedPageIds.length > 0) {
            const confirmed = new Map([...store.confirmed, ...toPageMap(commit.pages)])
            commit.deletedPageIds.forEach((id) => confirmed.delete(id))
            store.confirmed = confirmed
        }
        holdStructure(commit)
        if (commit.doneIds.length > 0) {
            commit.doneIds.forEach((id) => unstoredIds.delete(id))
            store.queue = store.queue.filter(({ id }) => !commit.doneIds.includes(id))
        }
        show({ status: 'ready', isComplete: commit.cursor !== null, settings: commit.settings ?? store.state.settings })
        const { sources = [], views = [], deletedSourceIds = [], deletedViewIds = [] } = commit
        const news = [commit.pages, commit.deletedPageIds, commit.doneIds, sources, views, deletedSourceIds, deletedViewIds]
        if (news.some((items) => items.length > 0) || commit.settings !== undefined) tabs.notify({ type: 'stored' })
        const isVaultNeeded =
            store.state.vault.keys === null ? commit.pages.some(({ encryption }) => encryption !== null) : commit.settings !== undefined
        if (isVaultNeeded) void vault.load().catch((error: unknown) => !isApiError(error) && console.error('[memo] 잠금의 열쇠를 받지 못했다', error))
    }

    const showOverview = async () => {
        const { folders, recentPages } = await api.readOverview()
        store.confirmed = toPageMap([...folders, ...recentPages])
        show({ status: 'ready' })
    }

    const send = async (queue: readonly QueuedOperation[]): Promise<readonly MemoOutcome[]> => {
        const [first] = queue
        if (first === undefined) return []

        const batch = queue.slice(0, BATCH_SIZE)
        try {
            return [...(await api.send(batch)), ...(await send(queue.slice(BATCH_SIZE)))]
        } catch (error) {
            if (!isApiError(error) || !isRefusedOperation(error)) throw error
            if (batch.length === 1) return [{ id: first.id, status: 'rejected', error: { code: error.code } }, ...(await send(queue.slice(1)))]
        }

        const half = Math.ceil(batch.length / 2)
        return [...(await send(batch.slice(0, half))), ...(await send(batch.slice(half))), ...(await send(queue.slice(BATCH_SIZE)))]
    }

    /** Without a cursor it reads everything, and forgets the pages that the hub no longer has at the end. */
    const readChanges = async (firstCursor: string | null, doneIds: readonly string[]) => {
        const knownIds = new Set<string>()

        const readNext = async (cursor: string | null): Promise<void> => {
            const answer = await api.readChanges(cursor)
            const { values, deleted, settings, nextCursor, hasMore } = answer
            const fromOthers = takeReceived(store.confirmed, answer)
            const pages = [...answer.pages.map((page) => ({ ...page, values: values[page.id] ?? {} })), ...fromOthers.pages]
            const listDeleted = (entity: string) => deleted.filter((gone) => gone.entity === entity).map(({ id }) => id)
            const isEverything = firstCursor === null
            pages.forEach(({ id }) => knownIds.add(id))
            const forgottenIds = isEverything && !hasMore ? [...store.confirmed.keys()].filter((id) => !knownIds.has(id)) : []
            const deletedPageIds = [...listDeleted('page'), ...fromOthers.deletedPageIds, ...forgottenIds]
            const lostParts = listPartsOf(store, deletedPageIds)

            await storeAnswer({
                pages: pages.filter(({ id, seq }) => seq >= (store.confirmed.get(id)?.seq ?? 0)),
                deletedPageIds,
                sources: [...answer.sources, ...answer.received.flatMap(({ sources }) => sources)],
                views: [...answer.views, ...answer.received.flatMap(({ views }) => views)],
                deletedSourceIds: [...listDeleted('source'), ...lostParts.sourceIds],
                deletedViewIds: [...listDeleted('view'), ...lostParts.viewIds],
                cursor: isEverything && hasMore ? null : nextCursor,
                doneIds: hasMore ? [] : doneIds,
                settings: settings ?? undefined,
            })
            if (hasMore) await readNext(nextCursor)
        }

        await readNext(firstCursor)
    }

    const sendBodies = async () => {
        const hasSent = [await openBodies.sendAll(), await lockedBodies.sendAll()]
        if (hasSent.includes(true)) tabs.notify({ type: 'stored' })
    }

    const exchange = async (scope: SyncScope) => {
        const { heardSeq } = store
        if (scope === 'everything') store.hasSharedNews = false
        const { queue: storedQueue, cursor } = await withDatabase((database) => database.readProgress())
        const queue = sortQueue([...storedQueue, ...store.queue.filter(({ id }) => unstoredIds.has(id))])
        if (scope === 'bodies' && queue.length === 0) return sendBodies()
        if (cursor === null && store.confirmed.size === 0) await showOverview()

        const outcomes = await send(queue)
        await sendBodies()
        const doneIds = outcomes.map(({ id }) => id)
        try {
            await readChanges(cursor, doneIds)
        } catch (error) {
            if (!isApiError(error) || error.code !== CURSOR_EXPIRED_CODE) throw error
            await readChanges(null, doneIds)
        }

        learnSeqs([...store.confirmed.values()])
        store.knownSeq = Math.max(store.knownSeq, heardSeq)
        await lockedBodies.adopt([...store.confirmed.keys()].filter(isLocked))
        await openBodies.catchUp()
        await lockedBodies.catchUp()

        const refusedCodes = outcomes.flatMap((outcome) => (outcome.status === 'rejected' ? [outcome.error.code] : []))
        if (refusedCodes.length > 0) store.handlers?.onRefused(refusedCodes)
    }

    const getRetryDelay = (error: unknown) => {
        const waitSeconds = isApiError(error) ? error.details?.retryAfterSeconds : undefined
        if (typeof waitSeconds === 'number') return waitSeconds * MS_PER_SECOND
        return retryDelaysMs[Math.min(store.failureCount, retryDelaysMs.length - 1)]
    }

    const handleFailure = (error: unknown) => {
        if (isApiError(error) && error.status === HTTP_STATUS.UNAUTHORIZED) {
            store.handlers?.onSignedOut()
            return
        }
        if (!isApiError(error)) console.error('[memo] 동기화하지 못했다', error)

        show({
            connection: isApiError(error) && error.code === 'NETWORK' ? 'offline' : 'unavailable',
            status: store.state.status === 'loading' ? 'failed' : store.state.status,
        })
        store.retryTimer = setTimeout(() => void sync(), getRetryDelay(error))
        store.failureCount += 1
    }

    const canKeep = () => store.handlers !== null && !store.isHidden && store.state.connection === 'online'

    const keepBodies = async () => {
        const pageIds = listKeptPageIds(store.confirmed, KEPT_COUNT, readChosenIds())
        await openBodies.keep(pageIds, canKeep)
        await lockedBodies.keep(pageIds.filter(isLocked), canKeep)
    }

    const syncUntilDone = async (): Promise<void> => {
        const scope = store.neededScope ?? 'everything'
        store.neededScope = null
        clearTimeout(store.retryTimer)
        const slowTimer = setTimeout(() => show({ isSlow: true }), SLOW_MS)
        try {
            await runExclusively(() => exchange(scope))
        } catch (error) {
            if (store.handlers !== null) handleFailure(error)
            return
        } finally {
            clearTimeout(slowTimer)
            if (store.state.isSlow) show({ isSlow: false })
        }
        store.failureCount = 0
        if (store.state.connection !== 'online') {
            show({ connection: 'online' })
            void files.wake()
        }
        if (store.neededScope !== null && store.handlers !== null) await syncUntilDone()
        else if (scope === 'everything') void keepBodies()
    }

    /** Sends the waiting changes and reads what is new. A call while it runs makes it go around once more. */
    const sync = (scope: SyncScope = 'everything') => {
        store.neededScope = store.neededScope === 'everything' ? store.neededScope : scope
        if (store.handlers === null) return Promise.resolve()

        store.syncing ??= syncUntilDone().finally(() => {
            store.syncing = null
        })
        return store.syncing
    }

    const change = (...operations: readonly MemoOperation[]) => {
        const changedAt = new Date().toISOString()
        const added = operations.map((operation) => {
            store.lastOrder = Math.max(store.lastOrder + 1, Date.now())
            return { id: crypto.randomUUID(), order: store.lastOrder, changedAt, operation }
        })
        added.forEach(({ id }) => unstoredIds.add(id))
        store.queue = [...store.queue, ...added]
        show()

        const storeChange = async () => {
            try {
                await withDatabase(async (database) => {
                    await database.enqueue(added)
                    added.forEach(({ id }) => unstoredIds.delete(id))
                })
                tabs.notify({ type: 'stored' })
            } catch (error) {
                console.error('[memo] 바꾼 것을 기기에 저장하지 못했다', error)
            }
            await sync()
        }
        void storeChange()
    }

    const imports = createImportStore({ jobs: importJobs, start: startImport, hold: holdImport, onPages: () => void sync() })

    const openVault = (open: (secret: string) => Promise<boolean>) => async (secret: string) => {
        const isOpen = await open(secret)
        if (isOpen) lockedBodies.handleOpen()
        return isOpen
    }

    /** Shows at once and is taken back when the hub cannot be reached, because settings do not wait in the queue. */
    const changeSettings = async (changes: Partial<MemoSettings>) => {
        const { settings: before } = store.state
        show({ settings: { ...before, ...changes, client: { ...before.client, ...changes.client } } })
        try {
            const settings = await api.changeSettings(changes)
            show({ settings })
            await withDatabase((database) => database.writeSettings(settings))
            tabs.notify({ type: 'stored' })
        } catch (error) {
            show({ settings: before })
            throw error
        }
    }

    /** Begins to read and to listen. Returns what ends it. */
    const start = (handlers: MemoStoreHandlers) => {
        store.handlers = handlers
        files.start()
        const readTabs = async () => {
            await readStored()
            await openBodies.readStored()
            await lockedBodies.readStored()
            await files.readStored()
        }
        const stopListening = tabs.listen((message) => {
            if (message.type === 'edit') getBodies(message.pageId).receiveEdit(message.pageId, message.update)
            else void readTabs()
        })
        live.wake()
        const stopWatching = watch({
            onWake: () => {
                store.isHidden = false
                live.wake()
                presence.wake()
                void sync()
                void files.wake()
            },
            onHide: () => {
                store.isHidden = true
                live.pause()
                presence.leave()
                void openBodies.leaveVersions()
            },
        })
        const begin = async () => {
            try {
                await readTabs()
            } catch (error) {
                console.error('[memo] 기기에 저장한 메모를 읽지 못했다', error)
            }
            await sync()
            void files.sendAll()
        }
        void begin()

        return () => {
            store.handlers = null
            clearTimeout(store.retryTimer)
            clearTimeout(store.newsTimer)
            store.newsTimer = undefined
            live.stop()
            presence.stop()
            stopListening()
            stopWatching()
            openBodies.stop()
            lockedBodies.stop()
            files.stop()
        }
    }

    return {
        getState: () => store.state,
        subscribe: (listener: () => void) => {
            listeners.add(listener)
            return () => {
                listeners.delete(listener)
            }
        },
        /** `listener` runs when the notifications of the user may be others than before. */
        listenNotifications: (listener: () => void) => {
            notificationListeners.add(listener)
            return () => {
                notificationListeners.delete(listener)
            }
        },
        /** `listener` runs when the calendar has changed, or what a page is connected to. */
        listenConnections: (listener: ConnectionListener) => {
            connectionListeners.add(listener)
            return () => {
                connectionListeners.delete(listener)
            }
        },
        measureBodies: () => withDatabase((database) => database.measureBodies()),
        /** The calendar as this device has last seen it. */
        calendar: {
            /** Resolves to `null` when nothing was seen, or when this device cannot store anything. */
            read: () => withDatabase((database) => database.readCalendar()).catch(() => null),
            update: async (change: (calendar: StoredCalendar) => StoredCalendar) => {
                try {
                    await withDatabase(async (database) => database.writeCalendar(change((await database.readCalendar()) ?? EMPTY_CALENDAR)))
                } catch (error) {
                    console.error('[memo] 캘린더를 기기에 저장하지 못했다', error)
                }
            },
        },
        /** What the hub has last worked out for the rows of a source, as this device has seen it. */
        hubValues: {
            /** Resolves to `null` when nothing was seen, or when this device cannot store anything. */
            read: (sourceId: string) => withDatabase((database) => database.readHubValues(sourceId)).catch(() => null),
            update: async (sourceId: string, change: (values: HubValues) => HubValues) => {
                try {
                    await withDatabase(async (database) =>
                        database.writeHubValues(sourceId, change((await database.readHubValues(sourceId)) ?? new Map())),
                    )
                } catch (error) {
                    console.error('[memo] 수식의 결과를 기기에 저장하지 못했다', error)
                }
            },
        },
        /** `listener` runs when a conversation about an open page has changed. */
        listenThreads: (listener: ThreadListener) => {
            threadListeners.add(listener)
            return () => {
                threadListeners.delete(listener)
            }
        },
        /** Who else is on the open pages. */
        presence: { join: presence.join, showCursor: presence.showCursor, move: presence.move },
        start,
        sync,
        change,
        changeSettings,
        receiveStructure,
        savePageState,
        bodies: {
            getBody: (pageId: string) => getBodies(pageId).getBody(pageId),
            subscribe: (pageId: string, listener: () => void) => getBodies(pageId).subscribe(pageId, listener),
            setHeld: (pageId: string, isHeld: boolean) => getBodies(pageId).setHeld(pageId, isHeld),
            retry: (pageId: string) => getBodies(pageId).retry(pageId),
            discard: (pageId: string) => getBodies(pageId).discard(pageId),
            leaveVersions: openBodies.leaveVersions,
        },
        files,
        imports,
        /** Takes files for the text of a memo. Those of a locked memo leave this device encrypted. */
        addFiles: async (pageId: string, added: readonly File[], kind?: MemoFileKind) => {
            const result = await files.add(added, { kind, lock: lockedBodies.getFileLock(pageId), pageId: getPlaceOfFiles(pageId) })
            lockedBodies.addFiles(pageId, result)
            return result
        },
        /** Takes files for a property of a row. */
        addValueFiles: (rowId: string, added: readonly File[]) => files.add(added, { pageId: getPlaceOfFiles(rowId) }),
        vault: {
            load: vault.load,
            isOpen: vault.isOpen,
            open: openVault((password: string) => vault.open(password)),
            recover: openVault((code: string) => vault.recover(code)),
            create: vault.create,
            reset: vault.reset,
            changePassword: vault.changePassword,
            /** Locks all memos that are open. What was written is encrypted first. */
            close: async () => {
                await lockedBodies.flush()
                vault.close()
                lockedBodies.handleClose()
                files.dropSecrets()
            },
        },
        readLocked: lockedBodies.read,
        lock: lockedBodies.lock,
        unlock: lockedBodies.unlock,
        /** Deletes what this device has of the user, for the sign-out. */
        forget: async () => {
            try {
                await imports.forget()
            } finally {
                await withDatabase((database) => database.destroy())
            }
        },
    }
}

export type MemoStore = ReturnType<typeof createMemoStore>
