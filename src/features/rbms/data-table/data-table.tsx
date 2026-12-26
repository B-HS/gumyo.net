import type { ReactNode } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@sharpening/core/components/table'
import { cn } from '@sharpening/core/lib/cn'
import { RowTable, type RowTableProps } from '@shared/ui/row-table'

const HIDE_BELOW_CLASS = { sm: 'max-sm:hidden', md: 'max-md:hidden', lg: 'max-lg:hidden' } as const

export type DataTableColumn<Row> = {
    key: string
    label: string
    /** Width in pixels. Give one to every column but the flexible one. */
    width?: number
    align?: 'start' | 'end'
    /** Takes the rest of the width and shortens its text. */
    isFlexible?: boolean
    /** For numbers, dates and hashes. */
    isMono?: boolean
    hideBelow?: keyof typeof HIDE_BELOW_CLASS
    renderCell: (row: Row, index: number) => ReactNode
}

export type DataTableProps<Row> = {
    /** Name of the table. Say that it is loading while `rows` is `undefined`. */
    label: string
    columns: readonly DataTableColumn<Row>[]
    /** `undefined` draws a skeleton. Draw `EmptyState` instead of the table when there is no row. */
    rows: readonly Row[] | undefined
    getRowKey: (row: Row, index: number) => string
    isRowMuted?: (row: Row) => boolean
    skeletonRowCount?: number
    density?: RowTableProps['density']
}

const DEFAULT_SKELETON_ROW_COUNT = 10

const getColumnClassName = ({ align, isFlexible, hideBelow }: Pick<DataTableColumn<never>, 'align' | 'isFlexible' | 'hideBelow'>) =>
    cn(align === 'end' && 'text-end', isFlexible && 'max-w-0 min-w-32', hideBelow && HIDE_BELOW_CLASS[hideBelow])

/**
 * Table whose columns are data. It is as high as its rows and only scrolls sideways, so the page around it scrolls.
 * Page a long list on the server or use `DeferredDataTable`.
 */
export const DataTable = <Row,>({
    label,
    columns,
    rows,
    getRowKey,
    isRowMuted,
    skeletonRowCount = DEFAULT_SKELETON_ROW_COUNT,
    density,
}: DataTableProps<Row>) => (
    <RowTable aria-label={label} aria-busy={rows === undefined || undefined} density={density}>
        <TableHeader>
            <TableRow>
                {columns.map((column) => (
                    <TableHead key={column.key} style={{ width: column.width }} className={getColumnClassName(column)}>
                        {column.label}
                    </TableHead>
                ))}
            </TableRow>
        </TableHeader>
        <TableBody>
            {rows === undefined
                ? Array.from({ length: skeletonRowCount }, (_, index) => (
                      <TableRow key={index}>
                          {columns.map((column) => (
                              <TableCell key={column.key} className={getColumnClassName(column)}>
                                  <Skeleton className={cn('h-3 w-3/5', column.align === 'end' && 'ms-auto')} />
                              </TableCell>
                          ))}
                      </TableRow>
                  ))
                : rows.map((row, index) => (
                      <TableRow key={getRowKey(row, index)}>
                          {columns.map((column) => (
                              <TableCell
                                  key={column.key}
                                  className={cn(
                                      getColumnClassName(column),
                                      column.isFlexible && 'truncate',
                                      column.isMono && 'font-mono text-2xs',
                                      isRowMuted?.(row) && 'text-muted-foreground',
                                  )}>
                                  {column.renderCell(row, index)}
                              </TableCell>
                          ))}
                      </TableRow>
                  ))}
        </TableBody>
    </RowTable>
)
