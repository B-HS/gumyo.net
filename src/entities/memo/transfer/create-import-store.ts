import { EMPTY_PROGRESS, type ImportJob, type ImportLeft } from '@entities/memo/transfer/import.type'
import type { ImportJobDatabase } from '@entities/memo/transfer/import-job-database'
import type { ImportAnswer } from '@entities/memo/transfer/import-message.type'
import type { StartImport } from '@entities/memo/transfer/start-import'
import type { TransferFailure } from '@entities/memo/transfer/try-patiently'

export type ImportState = {
    /** `waiting` is for one that has begun and does not go on by itself. */
    status: 'idle' | 'reading' | 'sending' | 'waiting' | 'done'
    /** How many memos, folders and rows there are. It is not known before the files are read. */
    count: number | null
    doneCount: number
    /** Without what the hub did not take. */
    importedCount: number
    /** The file that is on its way. */
    fileName: string | null
    left: readonly ImportLeft[]
    failure: TransferFailure | null
    /** What came is in this folder. It is `null` for a single memo. */
    folderId: string | null
    /** Whether it can go on after the page was closed. */
    isKept: boolean
}

type ImportStoreOptions = {
    jobs: ImportJobDatabase
    start: StartImport
    /** Tells whether another tab of the user is at it, and keeps the others away until what it returns is called. */
    hold: () => Promise<(() => void) | null>
    /** New pages are at the hub. */
    onPages: () => void
}

export const INITIAL_IMPORT: ImportState = {
    status: 'idle',
    count: null,
    doneCount: 0,
    importedCount: 0,
    fileName: null,
    left: [],
    failure: null,
    folderId: null,
    isKept: true,
}

/** Runs one import at a time. It goes on while the user does something else, and after a reload from where it was. */
export const createImportStore = ({ jobs, start, hold, onPages }: ImportStoreOptions) => {
    const listeners = new Set<() => void>()
    const store: { state: ImportState; job: ImportJob | null; stop: (() => void) | null; release: (() => void) | null } = {
        state: INITIAL_IMPORT,
        job: null,
        stop: null,
        release: null,
    }

    const show = (changes: Partial<ImportState>) => {
        store.state = { ...store.state, ...changes }
        listeners.forEach((listener) => listener())
    }

    const rest = () => {
        store.stop = null
        store.release?.()
        store.release = null
    }

    const keepProgress = async (job: ImportJob) => {
        if (!store.state.isKept) return
        try {
            await jobs.writeProgress(job.progress)
        } catch (error) {
            console.error('[memo] 가져온 곳까지를 기기에 적지 못했다', error)
        }
    }

    const forgetJob = async () => {
        store.job = null
        try {
            await jobs.clear()
        } catch (error) {
            console.error('[memo] 끝난 가져오기를 기기에서 지우지 못했다', error)
        }
    }

    const receive = (answer: ImportAnswer) => {
        const { job } = store
        if (job === null || store.stop === null) return
        switch (answer.type) {
            case 'plan':
                show({ status: 'sending', count: answer.count })
                return
            case 'news': {
                const { progress, fileName } = answer.news
                show({ doneCount: progress.doneCount, importedCount: progress.importedCount, left: progress.left, fileName })
                if (progress.doneSteps === job.progress.doneSteps) return
                store.job = { ...job, progress }
                void keepProgress(store.job)
                onPages()
                return
            }
            case 'done': {
                const { doneCount, importedCount, left, folderId } = answer.result
                rest()
                show({ status: 'done', doneCount, importedCount, left, folderId, fileName: null })
                void forgetJob()
                onPages()
                return
            }
            case 'stopped':
                rest()
                show({ status: 'waiting', failure: answer.failure, fileName: null })
        }
    }

    const run = async (job: ImportJob) => {
        const release = await hold()
        if (release === null) return false
        store.job = job
        store.release = release
        show({
            status: 'reading',
            failure: null,
            doneCount: job.progress.doneCount,
            importedCount: job.progress.importedCount,
            left: job.progress.left,
            fileName: null,
        })
        store.stop = start(job, receive)
        return true
    }

    return {
        getState: () => store.state,
        subscribe: (listener: () => void) => {
            listeners.add(listener)
            return () => {
                listeners.delete(listener)
            }
        },
        /** Finds what was left from before. Resolves to whether there is something that can go on. */
        restore: async () => {
            if (store.state.status !== 'idle') return false
            try {
                const job = await jobs.read()
                const release = job === null ? null : await hold()
                if (job === null || release === null || store.state.status !== 'idle') return false
                release()
                store.job = job
                show({ status: 'waiting', doneCount: job.progress.doneCount, importedCount: job.progress.importedCount, left: job.progress.left })
                return true
            } catch (error) {
                console.error('[memo] 남은 가져오기를 읽지 못했다', error)
                return false
            }
        },
        begin: async (chosen: Omit<ImportJob, 'seed' | 'progress'>) => {
            const job = { ...chosen, seed: crypto.randomUUID(), progress: EMPTY_PROGRESS }
            show({ ...INITIAL_IMPORT, status: 'reading' })
            try {
                await jobs.write(job)
            } catch (error) {
                console.error('[memo] 가져올 파일을 기기에 둘 수 없어 이 화면을 여는 동안에만 가져온다', error)
                show({ isKept: false })
            }
            if (!(await run(job))) show(INITIAL_IMPORT)
        },
        /** Goes on from the last step that was finished. */
        resume: async () => {
            if (store.job !== null && store.stop === null) await run(store.job)
        },
        /** Lets the user go on later. What came already stays. */
        pause: () => {
            if (store.stop === null) return
            store.stop()
            rest()
            show({ status: 'waiting', failure: null, fileName: null })
        },
        /** Forgets the rest. What came already stays. */
        discard: async () => {
            store.stop?.()
            rest()
            await forgetJob()
            show(INITIAL_IMPORT)
        },
        /** Makes room for the next one. */
        dismiss: () => {
            if (store.state.status === 'done') show(INITIAL_IMPORT)
        },
        /** Deletes the files from this device, for the sign-out. */
        forget: async () => {
            store.stop?.()
            rest()
            store.job = null
            await jobs.clear()
        },
    }
}

export type ImportStore = ReturnType<typeof createImportStore>
