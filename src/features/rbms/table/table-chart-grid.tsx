import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { TableSnapshotEntry, TableSnapshotRecord } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import { TableChartCard, type TableChartCardProps } from '@features/rbms/table/table-chart-card'

export type TableChartGridProps = Pick<TableChartCardProps, 'symbol' | 'isRecordPending' | 'onOpen'> & {
    label: string
    entries: readonly TableSnapshotEntry[]
    records: Record<string, TableSnapshotRecord> | null
}

const EMPTY_CELL_LAYOUTS = [
    { columns: 2, className: 'sm:hidden' },
    { columns: 3, className: 'max-sm:hidden lg:hidden' },
    { columns: 4, className: 'max-lg:hidden xl:hidden' },
    { columns: 5, className: 'max-xl:hidden 2xl:hidden' },
    { columns: 6, className: 'max-2xl:hidden' },
] as const

const countEmptyCells = (entryCount: number, columns: number) => (columns - (entryCount % columns)) % columns

/** Cards of one level in 2 to 6 columns. Empty cells fill the last row. `TableDeferredGrid` knows its height, so change both together. */
export const TableChartGrid: FC<TableChartGridProps> = ({ label, entries, records, isRecordPending, ...cardProps }) => (
    <ul
        aria-label={label}
        aria-busy={isRecordPending || undefined}
        className='grid min-w-0 grid-cols-2 gap-px bg-border sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6'>
        {entries.map((entry) => (
            <li key={entry.md5} className='min-w-0'>
                <TableChartCard {...cardProps} entry={entry} record={records?.[entry.md5]} isRecordPending={isRecordPending} />
            </li>
        ))}
        {EMPTY_CELL_LAYOUTS.flatMap(({ columns, className }) =>
            Array.from({ length: countEmptyCells(entries.length, columns) }, (_, index) => (
                <li key={`${columns}-${index}`} data-slot='table-empty-cell' aria-hidden='true' className={cn('min-h-14 bg-card', className)} />
            )),
        )}
    </ul>
)
