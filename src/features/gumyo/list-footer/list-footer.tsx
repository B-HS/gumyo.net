import type { FC, ReactNode } from 'react'
import type { Pagination } from '@shared/api/api-envelope'
import { PAGE_NAV_LABELS } from '@shared/gumyo/constants/label'
import { createListHref, type ListAddress } from '@shared/gumyo/lib/list-query'
import { getPageOffset } from '@shared/lib/pagination'
import { CountText } from '@shared/ui/count-text'
import { formatCount } from '@shared/ui/format-count'
import { PageNav } from '@shared/ui/page-nav'

export type ListFooterProps = ListAddress & {
    /** `undefined` until the first result has arrived. For a list without pages pass only its `total`. */
    pagination: Pagination | Pick<Pagination, 'total'> | undefined
    hasFailed?: boolean
    /** Text after the count, such as how long the records are kept. */
    note?: ReactNode
}

const FIRST_PAGE = 1

const getRange = ({ page, limit, total }: Pagination) => {
    const start = getPageOffset(page, limit) + 1
    return start > total ? null : `${formatCount(start)}–${formatCount(Math.min(page * limit, total))}`
}

export const ListFooter: FC<ListFooterProps> = ({ pathname, query, pagination, hasFailed = false, note }) => {
    const paged = pagination && 'page' in pagination ? pagination : null
    const range = paged ? getRange(paged) : null
    const pendingText = hasFailed ? '불러오지 못함' : '불러오는 중'

    return (
        <PageNav
            page={paged?.page ?? FIRST_PAGE}
            totalPages={paged?.totalPages ?? 0}
            labels={PAGE_NAV_LABELS}
            hasEdgeLinks
            prefetch={false}
            getHref={(page) => createListHref(pathname, query, { page })}
            leading={
                <>
                    <span role='status' className='shrink-0 text-2xs whitespace-nowrap text-muted-foreground'>
                        {pagination ? <CountText label='총' value={pagination.total} unit='개' /> : pendingText}
                        {range ? <span className='font-mono tabular-nums'> · {range}</span> : null}
                    </span>
                    {note ? <span className='min-w-0 truncate text-2xs leading-normal text-muted-foreground max-sm:hidden'>{note}</span> : null}
                </>
            }
        />
    )
}
