import type { ReactNode } from 'react'
import type { SortOrder } from '@shared/gumyo/lib/list-query'

export type ResourceTableColumn<Row> = {
    key: string
    label: string
    /** Value of `sort` in the address. Without it the column cannot be sorted. */
    sortKey?: string
    /** Order of the first press. Use `desc` for dates and amounts. */
    firstOrder?: SortOrder
    align?: 'start' | 'end'
    /** Reaches the head and every cell of the column. */
    className?: string
    /** Stays in view below 768px. The other columns move behind these and are reached by scrolling the table sideways. */
    isPriority?: boolean
    render: (row: Row) => ReactNode
}

export type ResourceTableSort = { key: string; order: SortOrder }
