import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { TableCell, TableRow } from '@sharpening/core/components/table'
import { cn } from '@sharpening/core/lib/cn'

export type ResourceTableSkeletonProps = {
    columns: readonly { key: string; align?: 'start' | 'end'; className?: string }[]
    rowCount: number
}

/** Rows of a list that is loading, as high as the real ones. */
export const ResourceTableSkeleton: FC<ResourceTableSkeletonProps> = ({ columns, rowCount }) =>
    Array.from({ length: rowCount }, (_, index) => (
        <TableRow key={index} aria-hidden='true'>
            {columns.map(({ key, align, className }) => (
                <TableCell key={key} className={className}>
                    <Skeleton className={cn('h-3 w-full max-w-24', align === 'end' && 'ms-auto')} />
                </TableCell>
            ))}
        </TableRow>
    ))
