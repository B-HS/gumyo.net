import type { FC } from 'react'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@sharpening/core/components/table'
import { EmptyState } from '@shared/ui/empty-state'
import { RowTable } from '@shared/ui/row-table'

export type InventoryTableProps = {
    title: string
    rows: readonly { label: string; count: number }[]
    emptyTitle: string
}

export const InventoryTable: FC<InventoryTableProps> = ({ title, rows, emptyTitle }) => {
    if (rows.length === 0) return <EmptyState size='inline' title={emptyTitle} />

    return (
        <RowTable aria-label={title}>
            <TableHeader>
                <TableRow>
                    <TableHead scope='col'>{title}</TableHead>
                    <TableHead scope='col' className='text-end'>
                        Qty
                    </TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {rows.map(({ label, count }) => (
                    <TableRow key={label}>
                        <TableCell>{label}</TableCell>
                        <TableCell className='text-end font-mono text-2xs'>{count}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </RowTable>
    )
}
