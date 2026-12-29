import { openIndexedMemoDatabase } from '@entities/memo/sync/indexed-memo-database'
import { memoApi } from '@entities/memo/sync/memo.api'
import { createMemoStore, type MemoStoreOptions } from '@entities/memo/sync/memo-store'
import { createMemoryMemoDatabase } from '@entities/memo/sync/memory-memo-database'

const createTabs = (name: string): MemoStoreOptions['tabs'] => {
    const channels = new Set<BroadcastChannel>()

    return {
        notify: () => channels.forEach((channel) => channel.postMessage(null)),
        listen: (onStored) => {
            const channel = new BroadcastChannel(name)
            channel.onmessage = onStored
            channels.add(channel)
            return () => {
                channels.delete(channel)
                channel.close()
            }
        },
    }
}

const watchReturn = (onWake: () => void) => {
    const handleVisibilityChange = () => {
        if (document.visibilityState === 'visible') onWake()
    }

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
        api: memoApi,
        tabs: createTabs(name),
        watch: watchReturn,
        openDatabase: async () => {
            try {
                return await openIndexedMemoDatabase(name)
            } catch (error) {
                console.error('[memo] 이 브라우저에는 메모를 저장할 수 없어 화면을 닫을 때까지만 둔다', error)
                return createMemoryMemoDatabase()
            }
        },
        runExclusively: async (task) => {
            await navigator.locks.request(name, task)
        },
    })
}
