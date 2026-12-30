import type { StoredCalendar } from '@entities/memo/calendar/stored-calendar'
import type { MemoSource, MemoView } from '@entities/memo/database/database.schema'
import type { HubValues } from '@entities/memo/database/made-values'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { type BodyEdit, type MemoDatabase, type MemoStructure, sortQueue, type StoredBody, type StoredFile } from '@entities/memo/sync/memo-database'
import type { MemoSettings } from '@entities/memo/settings/settings.schema'
import type { VaultKey } from '@entities/memo/vault/vault.schema'
import type { QueuedOperation } from '@entities/memo/sync/operation.type'

/** Raise it when a stored page needs a field that it did not have. The pages are read from the hub again, and the waiting changes stay. */
const VERSION = 13

const STORE = {
    PAGES: 'pages',
    SOURCES: 'sources',
    VIEWS: 'views',
    QUEUE: 'queue',
    META: 'meta',
    BODIES: 'bodies',
    BODY_EDITS: 'body-edits',
    FILES: 'files',
    WAITING_FILES: 'waiting-files',
} as const
const WAITING_STORES: readonly string[] = [STORE.QUEUE, STORE.BODY_EDITS, STORE.WAITING_FILES]
const FILE_STORES: readonly string[] = [STORE.FILES, STORE.WAITING_FILES]
const CURSOR_KEY = 'cursor'
const SETTINGS_KEY = 'settings'
const VAULT_KEY = 'vault'
const CALENDAR_KEY = 'calendar'
const PAGE_INDEX = 'pageId'
const USE_INDEX = 'usedAt'

const toPromise = <Result>(request: IDBRequest<Result>) =>
    new Promise<Result>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
    })

const waitUntilDone = (transaction: IDBTransaction) =>
    new Promise<void>((resolve, reject) => {
        transaction.oncomplete = () => resolve()
        transaction.onerror = () => reject(transaction.error)
        transaction.onabort = () => reject(transaction.error)
    })

const createHubValuesKey = (sourceId: string) => `hub-values:${sourceId}`

const createStores = (database: IDBDatabase) => {
    const names = [...database.objectStoreNames]
    names.filter((name) => !WAITING_STORES.includes(name)).forEach((name) => database.deleteObjectStore(name))
    database.createObjectStore(STORE.PAGES, { keyPath: 'id' })
    database.createObjectStore(STORE.SOURCES, { keyPath: 'id' })
    database.createObjectStore(STORE.VIEWS, { keyPath: 'id' })
    database.createObjectStore(STORE.META)
    database.createObjectStore(STORE.BODIES, { keyPath: 'pageId' })
    if (!names.includes(STORE.QUEUE)) database.createObjectStore(STORE.QUEUE, { keyPath: 'id' })
    if (!names.includes(STORE.BODY_EDITS))
        database.createObjectStore(STORE.BODY_EDITS, { keyPath: 'key', autoIncrement: true }).createIndex(PAGE_INDEX, 'pageId')
    FILE_STORES.filter((name) => !database.objectStoreNames.contains(name)).forEach((name) =>
        database.createObjectStore(name, { keyPath: 'id' }).createIndex(USE_INDEX, 'usedAt'),
    )
}

const openDatabase = async (name: string) => {
    const request = indexedDB.open(name, VERSION)
    request.onupgradeneeded = () => createStores(request.result)
    const database = await toPromise(request)
    database.onversionchange = () => database.close()
    return database
}

/** Keeps the memos in IndexedDB. It rejects where the browser has none, as some do in private windows. */
export const openIndexedMemoDatabase = async (name: string): Promise<MemoDatabase> => {
    const database = await openDatabase(name)

    const readQueue = async (transaction: IDBTransaction) => {
        const queue: QueuedOperation[] = await toPromise(transaction.objectStore(STORE.QUEUE).getAll())
        return sortQueue(queue)
    }

    const readCursor = async (transaction: IDBTransaction) => {
        const cursor: string | null | undefined = await toPromise(transaction.objectStore(STORE.META).get(CURSOR_KEY))
        return cursor ?? null
    }

    const writeStructure = (
        transaction: IDBTransaction,
        { sources = [], views = [], deletedSourceIds = [], deletedViewIds = [] }: Partial<MemoStructure>,
    ) => {
        sources.forEach((source) => transaction.objectStore(STORE.SOURCES).put(source))
        views.forEach((view) => transaction.objectStore(STORE.VIEWS).put(view))
        deletedSourceIds.forEach((id) => {
            transaction.objectStore(STORE.SOURCES).delete(id)
            transaction.objectStore(STORE.META).delete(createHubValuesKey(id))
        })
        deletedViewIds.forEach((id) => transaction.objectStore(STORE.VIEWS).delete(id))
    }

    return {
        readAll: async () => {
            const transaction = database.transaction([STORE.PAGES, STORE.SOURCES, STORE.VIEWS, STORE.QUEUE, STORE.META])
            const sourcesRequest: IDBRequest<MemoSource[]> = transaction.objectStore(STORE.SOURCES).getAll()
            const viewsRequest: IDBRequest<MemoView[]> = transaction.objectStore(STORE.VIEWS).getAll()
            const pagesRequest: IDBRequest<MemoPage[]> = transaction.objectStore(STORE.PAGES).getAll()
            const settingsRequest: IDBRequest<MemoSettings | undefined> = transaction.objectStore(STORE.META).get(SETTINGS_KEY)
            const [pages, sources, views, queue, cursor, settings = null] = await Promise.all([
                toPromise(pagesRequest),
                toPromise(sourcesRequest),
                toPromise(viewsRequest),
                readQueue(transaction),
                readCursor(transaction),
                toPromise(settingsRequest),
            ])
            return { pages, sources, views, queue, cursor, settings }
        },
        readProgress: async () => {
            const transaction = database.transaction([STORE.QUEUE, STORE.META])
            const [queue, cursor] = await Promise.all([readQueue(transaction), readCursor(transaction)])
            return { queue, cursor }
        },
        enqueue: async (queue) => {
            const transaction = database.transaction(STORE.QUEUE, 'readwrite', { durability: 'strict' })
            queue.forEach((queued) => transaction.objectStore(STORE.QUEUE).put(queued))
            await waitUntilDone(transaction)
        },
        commitStructure: async (structure) => {
            const transaction = database.transaction([STORE.SOURCES, STORE.VIEWS, STORE.META], 'readwrite')
            writeStructure(transaction, structure)
            await waitUntilDone(transaction)
        },
        writePage: async (page) => {
            const transaction = database.transaction(STORE.PAGES, 'readwrite')
            transaction.objectStore(STORE.PAGES).put(page)
            await waitUntilDone(transaction)
        },
        commit: async ({ pages, deletedPageIds, cursor, doneIds, settings, ...structure }) => {
            const stores = [STORE.PAGES, STORE.SOURCES, STORE.VIEWS, STORE.QUEUE, STORE.META, STORE.BODIES]
            const transaction = database.transaction(stores, 'readwrite')
            writeStructure(transaction, structure)
            pages.forEach((page) => transaction.objectStore(STORE.PAGES).put(page))
            deletedPageIds.forEach((id) => {
                transaction.objectStore(STORE.PAGES).delete(id)
                transaction.objectStore(STORE.BODIES).delete(id)
            })
            doneIds.forEach((id) => transaction.objectStore(STORE.QUEUE).delete(id))
            transaction.objectStore(STORE.META).put(cursor, CURSOR_KEY)
            if (settings !== undefined) transaction.objectStore(STORE.META).put(settings, SETTINGS_KEY)
            await waitUntilDone(transaction)
        },
        readBody: async (pageId) => {
            const transaction = database.transaction([STORE.BODIES, STORE.BODY_EDITS])
            const bodyRequest: IDBRequest<StoredBody | undefined> = transaction.objectStore(STORE.BODIES).get(pageId)
            const editsRequest: IDBRequest<BodyEdit[]> = transaction.objectStore(STORE.BODY_EDITS).index(PAGE_INDEX).getAll(pageId)
            const [body = null, edits] = await Promise.all([toPromise(bodyRequest), toPromise(editsRequest)])
            return { body, edits }
        },
        measureBodies: async () => {
            const request: IDBRequest<StoredBody[]> = database.transaction(STORE.BODIES).objectStore(STORE.BODIES).getAll()
            return (await toPromise(request)).map(({ pageId, state }) => ({ pageId, size: state.byteLength }))
        },
        readEdits: () => {
            const request: IDBRequest<BodyEdit[]> = database.transaction(STORE.BODY_EDITS).objectStore(STORE.BODY_EDITS).getAll()
            return toPromise(request)
        },
        addEdit: async (edit) => {
            const transaction = database.transaction(STORE.BODY_EDITS, 'readwrite')
            const request = transaction.objectStore(STORE.BODY_EDITS).add(edit)
            await waitUntilDone(transaction)
            return Number(request.result)
        },
        commitBody: async ({ pageId, change, doneKeys }) => {
            const transaction = database.transaction([STORE.BODIES, STORE.BODY_EDITS], 'readwrite')
            const request: IDBRequest<StoredBody | undefined> = transaction.objectStore(STORE.BODIES).get(pageId)
            const stored = (await toPromise(request)) ?? null
            const body = change === null ? stored : change(stored)
            if (body !== null && body !== stored) transaction.objectStore(STORE.BODIES).put(body)
            doneKeys.forEach((key) => transaction.objectStore(STORE.BODY_EDITS).delete(key))
            await waitUntilDone(transaction)
            return body
        },
        writeSettings: async (settings) => {
            const transaction = database.transaction(STORE.META, 'readwrite')
            transaction.objectStore(STORE.META).put(settings, SETTINGS_KEY)
            await waitUntilDone(transaction)
        },
        readVault: async () => {
            const request: IDBRequest<readonly VaultKey[] | undefined> = database.transaction(STORE.META).objectStore(STORE.META).get(VAULT_KEY)
            return (await toPromise(request)) ?? null
        },
        writeVault: async (keys) => {
            const transaction = database.transaction(STORE.META, 'readwrite')
            transaction.objectStore(STORE.META).put(keys, VAULT_KEY)
            await waitUntilDone(transaction)
        },
        readCalendar: async () => {
            const request: IDBRequest<StoredCalendar | undefined> = database.transaction(STORE.META).objectStore(STORE.META).get(CALENDAR_KEY)
            return (await toPromise(request)) ?? null
        },
        writeCalendar: async (calendar) => {
            const transaction = database.transaction(STORE.META, 'readwrite')
            transaction.objectStore(STORE.META).put(calendar, CALENDAR_KEY)
            await waitUntilDone(transaction)
        },
        readHubValues: async (sourceId) => {
            const store = database.transaction(STORE.META).objectStore(STORE.META)
            const request: IDBRequest<HubValues | undefined> = store.get(createHubValuesKey(sourceId))
            return (await toPromise(request)) ?? null
        },
        writeHubValues: async (sourceId, values) => {
            const transaction = database.transaction(STORE.META, 'readwrite')
            transaction.objectStore(STORE.META).put(values, createHubValuesKey(sourceId))
            await waitUntilDone(transaction)
        },
        readFile: async (id) => {
            const transaction = database.transaction(FILE_STORES)
            const requests: IDBRequest<StoredFile | undefined>[] = FILE_STORES.map((name) => transaction.objectStore(name).get(id))
            const found = await Promise.all(requests.map(toPromise))
            return found.find((file) => file !== undefined) ?? null
        },
        listWaitingFileIds: async () => {
            const index = database.transaction(STORE.WAITING_FILES).objectStore(STORE.WAITING_FILES).index(USE_INDEX)
            return (await toPromise(index.getAllKeys())).map(String)
        },
        writeFile: async (file, limit) => {
            const transaction = database.transaction(FILE_STORES, 'readwrite')
            const files = transaction.objectStore(STORE.FILES)
            const waiting = transaction.objectStore(STORE.WAITING_FILES)
            const [target, other] = file.isWaiting ? [waiting, files] : [files, waiting]
            target.put(file)
            other.delete(file.id)
            const ids = await toPromise(files.index(USE_INDEX).getAllKeys())
            ids.slice(0, -limit).forEach((id) => files.delete(id))
            await waitUntilDone(transaction)
        },
        removeFile: async (id) => {
            const transaction = database.transaction(FILE_STORES, 'readwrite')
            FILE_STORES.forEach((name) => transaction.objectStore(name).delete(id))
            await waitUntilDone(transaction)
        },
        destroy: async () => {
            database.close()
            await toPromise(indexedDB.deleteDatabase(name))
        },
    }
}
