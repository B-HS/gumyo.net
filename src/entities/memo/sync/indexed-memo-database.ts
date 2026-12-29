import type { MemoPage } from '@entities/memo/page/page.schema'
import { type MemoDatabase, sortQueue } from '@entities/memo/sync/memo-database'
import type { QueuedOperation } from '@entities/memo/sync/operation.type'

/** Raise it when a stored page needs a field that it did not have. The pages are read from the hub again, and the waiting changes stay. */
const VERSION = 1

const STORE = { PAGES: 'pages', QUEUE: 'queue', META: 'meta' } as const
const CURSOR_KEY = 'cursor'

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

const createStores = (database: IDBDatabase) => {
    const names = [...database.objectStoreNames]
    names.filter((name) => name !== STORE.QUEUE).forEach((name) => database.deleteObjectStore(name))
    database.createObjectStore(STORE.PAGES, { keyPath: 'id' })
    database.createObjectStore(STORE.META)
    if (!names.includes(STORE.QUEUE)) database.createObjectStore(STORE.QUEUE, { keyPath: 'id' })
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

    return {
        readAll: async () => {
            const transaction = database.transaction([STORE.PAGES, STORE.QUEUE, STORE.META])
            const pagesRequest: IDBRequest<MemoPage[]> = transaction.objectStore(STORE.PAGES).getAll()
            const [pages, queue, cursor] = await Promise.all([toPromise(pagesRequest), readQueue(transaction), readCursor(transaction)])
            return { pages, queue, cursor }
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
        commit: async ({ pages, deletedPageIds, cursor, doneIds }) => {
            const transaction = database.transaction([STORE.PAGES, STORE.QUEUE, STORE.META], 'readwrite')
            pages.forEach((page) => transaction.objectStore(STORE.PAGES).put(page))
            deletedPageIds.forEach((id) => transaction.objectStore(STORE.PAGES).delete(id))
            doneIds.forEach((id) => transaction.objectStore(STORE.QUEUE).delete(id))
            transaction.objectStore(STORE.META).put(cursor, CURSOR_KEY)
            await waitUntilDone(transaction)
        },
        destroy: async () => {
            database.close()
            await toPromise(indexedDB.deleteDatabase(name))
        },
    }
}
