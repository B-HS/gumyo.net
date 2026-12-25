import type { ComponentProps, FC } from 'react'
import { Table } from '@sharpening/core/components/table'
import { cn } from '@sharpening/core/lib/cn'

export type RowTableProps = ComponentProps<typeof Table> & {
    /** Body row height: 36px, 56px or the height of the content. Override `--row-table-height` in `className` to change it at a breakpoint. */
    density?: 'single' | 'double' | 'auto'
}

const FIXED_ROW_CLASS = '[&_td]:h-(--row-table-height) [&_td]:py-0 [&_tbody>tr:last-child>td]:h-[calc(var(--row-table-height)_-_1px)]'

const DENSITY_CLASS = {
    single: `[--row-table-height:--spacing(9)] ${FIXED_ROW_CLASS}`,
    double: `[--row-table-height:--spacing(14)] ${FIXED_ROW_CLASS}`,
    auto: '',
} as const

export const RowTable: FC<RowTableProps> = ({ density = 'single', className, ...props }) => (
    <Table
        data-slot='row-table'
        {...props}
        className={cn(
            '[&_th]:normal-case [&_thead_tr]:hover:bg-transparent [&_tr>:first-child]:ps-3.5 [&_tr>:last-child]:pe-3.5',
            DENSITY_CLASS[density],
            className,
        )}
    />
)
