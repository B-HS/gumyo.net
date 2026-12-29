'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { trashApi } from '@entities/memo/trash/trash.api'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { useSendEverything } from '@features/memo/memo-store/use-send-everything'

/** Deletes for good. Both need a connection and resolve to whether it worked. */
export const useTrashCommands = () => {
    const t = useTranslations('memo')
    const store = useMemoStore()
    const sendEverything = useSendEverything()

    const run = async (task: () => Promise<{ pageCount: number }>) => {
        try {
            await sendEverything()
            const { pageCount } = await task()
            await store.sync()
            toast.success(t('purged', { count: pageCount }))
            return true
        } catch {
            toast.error(t('purgeFailed'))
            return false
        }
    }

    return {
        removeForGood: (pageId: string) => run(() => trashApi.removePage(pageId)),
        empty: () => run(trashApi.empty),
    }
}
