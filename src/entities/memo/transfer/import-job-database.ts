import type { ImportJob, ImportProgress } from '@entities/memo/transfer/import.type'
import { idbToPromise } from '@shared/lib/idb-to-promise'

/** Keeps the files and the progress of an import, so that it can go on after the page was closed. */
export type ImportJobDatabase = {
    read: () => Promise<ImportJob | null>
    write: (job: ImportJob) => Promise<void>
    writeProgress: (progress: ImportProgress) => Promise<void>
    /** Also for the sign-out. */
    clear: () => Promise<void>
}

const VERSION = 1
const STORE = 'job'
/** The progress has a place of its own, because the files must not be written with every step. */
const KEY = { JOB: 'job', PROGRESS: 'progress' } as const

export const createImportJobDatabase = (name: string): ImportJobDatabase => {
    const withStore = async <Result>(mode: IDBTransactionMode, task: (store: IDBObjectStore) => Promise<Result>) => {
        const request = indexedDB.open(name, VERSION)
        request.onupgradeneeded = () => request.result.createObjectStore(STORE)
        const database = await idbToPromise(request)
        try {
            const transaction = database.transaction(STORE, mode)
            const isDone = new Promise<void>((resolve, reject) => {
                transaction.oncomplete = () => resolve()
                transaction.onabort = () => reject(transaction.error)
            })
            const result = await task(transaction.objectStore(STORE))
            await isDone
            return result
        } finally {
            database.close()
        }
    }

    return {
        read: () =>
            withStore('readonly', async (store) => {
                const [job, progress]: [Omit<ImportJob, 'progress'> | undefined, ImportProgress | undefined] = await Promise.all([
                    idbToPromise(store.get(KEY.JOB)),
                    idbToPromise(store.get(KEY.PROGRESS)),
                ])
                return job === undefined || progress === undefined ? null : { ...job, progress }
            }),
        write: ({ progress, ...job }) =>
            withStore('readwrite', async (store) => {
                await Promise.all([idbToPromise(store.put(job, KEY.JOB)), idbToPromise(store.put(progress, KEY.PROGRESS))])
            }),
        writeProgress: (progress) =>
            withStore('readwrite', async (store) => {
                await idbToPromise(store.put(progress, KEY.PROGRESS))
            }),
        clear: () =>
            withStore('readwrite', async (store) => {
                await idbToPromise(store.clear())
            }),
    }
}
