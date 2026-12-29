'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { copySyncedBlock, type SyncedSource } from '@features/memo/synced-block/copy-synced-block'

/** Copies a synced block so that it can be pasted into another memo. */
export const useCopySynced = () => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const getName = usePageName()

    return (source: SyncedSource) => {
        const page = pages.get(source.pageId)
        const isCopied = copySyncedBlock(source, page === undefined ? t('memoUnknownTitle') : getName(page))
        if (isCopied) toast.success(t('synced.copied'))
        else toast.error(t('synced.copyFailed'))
    }
}
