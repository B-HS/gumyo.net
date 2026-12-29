'use client'

import { useQuery } from '@tanstack/react-query'
import { accessQueryOptions } from '@entities/memo/access/access.query'
import type { MemoPerson } from '@entities/memo/access/access.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { listWayUp } from '@entities/memo/page/page-tree'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'

const NOBODY: readonly MemoPerson[] = []
const FRESH_MS = 300_000

/** Whether others may see a page: it is of somebody else, or it or something above it is shared. */
export const useIsShared = (page: MemoPage | undefined) => {
    const { pages } = useMemoState()
    return page !== undefined && (page.share !== null || listWayUp(pages, page.id).some((above) => above.isShared))
}

/** The people who see a page. Nobody is asked for while only its owner does. */
export const usePagePeople = (page: MemoPage | undefined) => {
    const isShared = useIsShared(page)
    const { data } = useQuery({
        ...accessQueryOptions(page?.id ?? ''),
        enabled: isShared,
        staleTime: FRESH_MS,
        select: ({ owner, members }): readonly MemoPerson[] => [
            owner,
            ...members.flatMap(({ id, name, image, role }) => (role === 'none' ? [] : [{ id, name, image }])),
        ],
    })
    return isShared ? (data ?? NOBODY) : NOBODY
}
