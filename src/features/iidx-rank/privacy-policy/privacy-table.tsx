import type { FC, ReactNode } from 'react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@sharpening/core/components/table'
import { cn } from '@sharpening/core/lib/cn'

type PrivacyTableProps = {
    columns: readonly { id: string; label: string; className?: string }[]
    rows: readonly { id: string; cells: readonly ReactNode[] }[]
}

const CELL_CLASS_NAME = 'px-3 py-2 align-top whitespace-normal wrap-anywhere'
const ROW_HEADER_CLASS_NAME = 'h-auto text-xs leading-5 tracking-normal text-foreground normal-case'

export const PrivacyTable: FC<PrivacyTableProps> = ({ columns, rows }) => (
    <div className='table-wrapper min-w-0 border border-border'>
        <Table className='table-fixed leading-5'>
            <TableHeader>
                <TableRow className='hover:bg-transparent'>
                    {columns.map(({ id, label, className }) => (
                        <TableHead key={id} scope='col' className={cn(CELL_CLASS_NAME, 'leading-4 normal-case', className)}>
                            {label}
                        </TableHead>
                    ))}
                </TableRow>
            </TableHeader>
            <TableBody>
                {rows.map(({ id, cells: [header, ...cells] }) => (
                    <TableRow key={id} className='hover:bg-transparent'>
                        <TableHead scope='row' className={cn(CELL_CLASS_NAME, ROW_HEADER_CLASS_NAME)}>
                            {header}
                        </TableHead>
                        {columns.slice(1).map((column, index) => (
                            <TableCell key={column.id} className={CELL_CLASS_NAME}>
                                {cells[index]}
                            </TableCell>
                        ))}
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    </div>
)
