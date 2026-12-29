'use client'

import { useQuery } from '@tanstack/react-query'
import { listWayUp } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { findPublicationOf } from '@entities/memo/publication/publication'
import { publicationsQueryOptions } from '@entities/memo/publication/publication.query'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'

/** The publication that shows a memo, or `null`. The hub is asked only when the memo or something above it is published. */
export const usePublicationOf = (page: MemoPage) => {
    const { pages } = useMemoState()
    const isMaybeShown = listWayUp(pages, page.id).some(({ isPublished }) => isPublished)
    const { data } = useQuery({ ...publicationsQueryOptions(), enabled: isMaybeShown })
    return data === undefined || !isMaybeShown ? null : findPublicationOf(pages, page, data)
}
