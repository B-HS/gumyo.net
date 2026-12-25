import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { TableHead } from '@sharpening/core/components/table'
import { cn } from '@sharpening/core/lib/cn'
import type { ResourceTableSort } from '@features/gumyo/resource-table/resource-table.type'
import { createListHref, type ListAddress, type SortOrder } from '@shared/gumyo/lib/list-query'
import { LinkPending } from '@shared/ui/link-pending'
import { LIST_ROW_LINK_CLASS } from '@shared/ui/list-row-link.constant'

export type SortHeadProps = ListAddress & {
    label: string
    sortKey: string
    /** Order that the list has now. */
    sort?: ResourceTableSort
    firstOrder?: SortOrder
    isEndAligned?: boolean
    className?: string
}

const ORDER_STYLE = {
    asc: { ariaSort: 'ascending', Icon: ArrowUp, opposite: 'desc' },
    desc: { ariaSort: 'descending', Icon: ArrowDown, opposite: 'asc' },
} as const satisfies Record<SortOrder, unknown>

export const SortHead: FC<SortHeadProps> = ({ pathname, query, label, sortKey, sort, firstOrder = 'asc', isEndAligned = false, className }) => {
    const current = sort?.key === sortKey ? ORDER_STYLE[sort.order] : null
    const SortIcon = current?.Icon ?? ArrowUpDown

    return (
        <TableHead aria-sort={current?.ariaSort ?? 'none'} className={cn('relative', className)}>
            <Link
                href={createListHref(pathname, query, { sort: sortKey, order: current?.opposite ?? firstOrder })}
                scroll={false}
                prefetch={false}
                className={cn(
                    'flex items-center gap-1 leading-none transition-colors hover:text-foreground',
                    LIST_ROW_LINK_CLASS,
                    isEndAligned && 'justify-end',
                    current && 'text-foreground',
                )}>
                {label}
                <SortIcon aria-hidden='true' className={cn('block size-3 shrink-0', current && 'text-signal')} />
                <LinkPending />
            </Link>
        </TableHead>
    )
}
