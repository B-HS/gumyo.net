'use client'

import { useEffect } from 'react'
import { isListed } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { readStoredList, useStoredList, writeStoredList } from '@shared/hooks/use-stored-list'
import { RECENT_PAGES_KEY } from '@shared/memo/constants/device-key'

const MAX_RECENT = 30

/** The memos and databases that were opened last on this device, the last one first. The hub is not told, because that would be a request for every one of them. */
export const useRecentPages = (): readonly MemoPage[] => {
    const { pages } = useMemoState()
    return useStoredList(RECENT_PAGES_KEY).flatMap((id) => {
        const page = pages.get(id)
        return page === undefined || !isListed(page) ? [] : [page]
    })
}

export const useNotedOpening = (pageId: string | null) => {
    useEffect(() => {
        if (pageId === null) return
        const others = readStoredList(RECENT_PAGES_KEY).filter((id) => id !== pageId)
        writeStoredList(RECENT_PAGES_KEY, [pageId, ...others].slice(0, MAX_RECENT))
    }, [pageId])
}
