'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { pageApi } from '@entities/memo/page/page.api'
import { getPageHref } from '@entities/memo/page/page-href'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { useSendEverything } from '@features/memo/memo-store/use-send-everything'
import { getErrorMessage } from '@shared/api/api-error'

/** Copies a page with its text and what is below it. The hub does it, because this device does not have every text. */
export const useCopyPage = () => {
    const t = useTranslations('memo')
    const store = useMemoStore()
    const sendEverything = useSendEverything()

    return async (page: MemoPage) => {
        try {
            await sendEverything()
            const { id } = await pageApi.duplicate(page.id, crypto.randomUUID())
            await store.sync()
            const copy = store.getState().pages.get(id)
            toast.success(
                t('copy.done'),
                copy === undefined ? {} : { action: { label: t('copy.open'), onClick: () => void openHref(getPageHref(copy)) } },
            )
        } catch (error) {
            const isOffline = store.getState().connection !== 'online'
            toast.error(isOffline ? t('copy.needsConnection') : getErrorMessage(error, { MEMO_LIMIT_REACHED: t('copy.tooMany') }, t('copy.failed')))
        }
    }
}
