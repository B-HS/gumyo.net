'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { blockApi, MOVED_BLOCK_LIMIT } from '@entities/memo/block/block.api'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useSendEverything } from '@features/memo/memo-store/use-send-everything'
import { createBlockHref } from '@shared/memo/lib/memo-route'

/** Puts blocks at the end of another memo. Only the hub can change two texts at once, so what this device has written goes there first. */
export const useMoveBlocks = () => {
    const store = useMemoStore()
    const t = useTranslations('memo')
    const getName = usePageName()
    const sendEverything = useSendEverything()

    return async (page: MemoPage, blockIds: readonly string[], targetId: string) => {
        if (blockIds.length > MOVED_BLOCK_LIMIT) {
            toast.error(t('moveBlocks.tooMany', { count: MOVED_BLOCK_LIMIT }))
            return false
        }
        try {
            await sendEverything()
            await blockApi.move(page.id, blockIds, targetId)
            await store.sync()
        } catch {
            toast.error(t('moveBlocks.failed'))
            return false
        }
        const target = store.getState().pages.get(targetId)
        toast(t('moveBlocks.done', { name: target === undefined ? '' : getName(target) }), {
            action: { label: t('moveBlocks.show'), onClick: () => openHref(createBlockHref(targetId, blockIds[0] ?? null)) },
        })
        return true
    }
}
