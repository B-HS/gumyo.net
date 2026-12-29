'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { historyApi } from '@entities/memo/history/history.api'
import type { MemoVersion } from '@entities/memo/history/history.schema'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { useSendEverything } from '@features/memo/memo-store/use-send-everything'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const UNDO_DURATION_MS = 5000

/** What the user can do with the versions of a memo. The hub keeps them, so all of it needs a connection. Each resolves to whether it worked. */
export const useVersionCommands = (pageId: string) => {
    const queryClient = useQueryClient()
    const t = useTranslations('memo')
    const store = useMemoStore()
    const sendEverything = useSendEverything()

    const run = async (task: () => Promise<unknown>) => {
        try {
            await task()
        } catch {
            toast.error(t('versionFailed'))
            return false
        }
        void queryClient.invalidateQueries({ queryKey: MEMO_QUERY_KEY.HISTORY(pageId) })
        return true
    }

    const keep = (name: string) =>
        run(async () => {
            await sendEverything()
            await historyApi.keep(pageId, name)
            toast.success(t('versionKept'))
        })

    const rename = (versionId: string, name: string) => run(() => historyApi.rename(pageId, versionId, name || null))

    const remove = (versionId: string) => run(() => historyApi.remove(pageId, versionId))

    const bringBack = async (versionId: string) => {
        await sendEverything()
        await historyApi.restore(pageId, versionId)
        await store.sync()
    }

    /** What was there until just now is the last version that the hub left before it restored another one. */
    const undoRestore = () =>
        run(async () => {
            const { items } = await historyApi.read(pageId, '')
            const former = items.find((entry): entry is MemoVersion & { type: 'version' } => entry.type === 'version' && entry.reason === 'restore')
            if (former === undefined) throw new Error('the version from before is gone')
            await bringBack(former.id)
        })

    const restore = (versionId: string) =>
        run(async () => {
            await bringBack(versionId)
            toast.success(t('versionRestored'), {
                duration: UNDO_DURATION_MS,
                action: { label: t('undo'), onClick: () => void undoRestore() },
            })
        })

    return { keep, rename, remove, restore }
}
