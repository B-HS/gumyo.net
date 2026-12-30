import { bodyApi } from '@entities/memo/body/body.api'
import { fileApi } from '@entities/memo/file/file.api'
import { connectLive } from '@entities/memo/live/connect-live'
import { sendPresence } from '@entities/memo/live/presence.api'
import { openIndexedMemoDatabase } from '@entities/memo/sync/indexed-memo-database'
import { memoApi } from '@entities/memo/sync/memo.api'
import { createMemoStore, type MemoStoreOptions, type TabMessage } from '@entities/memo/sync/memo-store'
import { createMemoryMemoDatabase } from '@entities/memo/sync/memory-memo-database'
import { createImportJobDatabase } from '@entities/memo/transfer/import-job-database'
import { startImport } from '@entities/memo/transfer/start-import'
import { vaultApi } from '@entities/memo/vault/vault.api'
import { readStoredList } from '@shared/hooks/use-stored-list'
import { KEPT_PAGES_KEY } from '@shared/memo/constants/device-key'

const createTabs = (name: string): MemoStoreOptions['tabs'] => {
    const channels = new Set<BroadcastChannel>()

    return {
        notify: (message) => channels.forEach((channel) => channel.postMessage(message)),
        listen: (onMessage) => {
            const channel = new BroadcastChannel(name)
            channel.onmessage = ({ data }: MessageEvent<TabMessage>) => onMessage(data)
            channels.add(channel)
            return () => {
                channels.delete(channel)
                channel.close()
            }
        },
    }
}

const watchPage: MemoStoreOptions['watch'] = ({ onWake, onHide }) => {
    const handleVisibilityChange = () => {
        if (document.visibilityState === 'visible') onWake()
        else onHide()
    }

    if (document.visibilityState === 'hidden') onHide()
    window.addEventListener('online', onWake)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
        window.removeEventListener('online', onWake)
        document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
}

/** Creates the store of one user in this browser. Nothing is opened before `start`, so it may also be created on the server. */
export const createBrowserMemoStore = (userId: string) => {
    const name = `memo-${userId}`

    return createMemoStore({
        userId,
        api: memoApi,
        bodyApi,
        fileApi,
        vaultApi,
        tabs: createTabs(name),
        watch: watchPage,
        connectLive,
        sendPresence,
        openDatabase: async () => {
            try {
                return await openIndexedMemoDatabase(name)
            } catch (error) {
                console.error('[memo] 이 브라우저에는 메모를 저장할 수 없어 화면을 닫을 때까지만 둔다', error)
                return createMemoryMemoDatabase()
            }
        },
        readChosenIds: () => readStoredList(KEPT_PAGES_KEY),
        importJobs: createImportJobDatabase(`${name}-import`),
        startImport,
        holdImport: () =>
            new Promise((resolve, reject) => {
                const hold = (lock: Lock | null) => {
                    if (lock === null) {
                        resolve(null)
                        return null
                    }
                    return new Promise<void>((release) => resolve(release))
                }
                navigator.locks.request(`${name}-import`, { ifAvailable: true }, hold).catch(reject)
            }),
        runExclusively: async (task) => {
            await navigator.locks.request(name, task)
        },
        sendFilesExclusively: async (task) => {
            await navigator.locks.request(`${name}-files`, task)
        },
    })
}
