'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useEffectEvent } from 'react'
import { toast } from 'sonner'
import { hasNews } from '@entities/memo/page/page-news'
import type { MemoPage, PageNotify } from '@entities/memo/page/page.schema'
import { useMe } from '@features/memo/database/use-me'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

/** While others write, the page changes all the time. It counts as read once they pause, or when the user leaves. */
const READING_MS = 2000

/** Notes that the user has seen what others have changed in the open page. Nothing is sent for a page without news. */
export const useNotedVisits = (page: MemoPage | undefined) => {
    const me = useMe()
    const { savePageState } = useMemoStore()
    const pageId = page?.id
    const updatedAt = page?.updatedAt
    const isNew = page !== undefined && hasNews(page, me)

    const note = useEffectEvent((id: string) => {
        if (document.visibilityState !== 'visible') return
        /** The dot comes back with the next change when the hub could not be reached. */
        savePageState(id, { isVisited: true }).catch(() => undefined)
    })

    useEffect(() => {
        if (pageId === undefined || !isNew) return
        const state = { isNoted: false }
        const timer = setTimeout(() => {
            state.isNoted = true
            note(pageId)
        }, READING_MS)
        return () => {
            clearTimeout(timer)
            if (!state.isNoted) note(pageId)
        }
    }, [pageId, updatedAt, isNew])
}

/** What the user is told of about a page. */
export const usePageNotify = (page: MemoPage) => {
    const t = useTranslations('memo')
    const { savePageState } = useMemoStore()

    const changeNotify = async (notify: PageNotify | null) => {
        try {
            await savePageState(page.id, { notify })
        } catch {
            toast.error(t('settingsFailed'))
        }
    }

    return { notify: page.notify, changeNotify }
}
