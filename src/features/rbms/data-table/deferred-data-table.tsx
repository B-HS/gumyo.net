'use client'

import { DataTable, type DataTableProps } from '@features/rbms/data-table/data-table'
import { DeferredMount } from '@features/rbms/deferred-mount/deferred-mount'

export type DeferredDataTableProps<Row> = Omit<DataTableProps<Row>, 'rows' | 'density' | 'skeletonRowCount'> & {
    rows: readonly Row[]
    isInitiallyMounted?: boolean
}

const HEAD_HEIGHT_PX = 32
const ROW_HEIGHT_PX = 36
const MISSING_LAST_LINE_PX = 1

/**
 * One of many tables on a page, such as a folder of a difficulty table. It draws its rows once it comes near the visible area and keeps their height until then.
 * Mount the first ones initially.
 */
export const DeferredDataTable = <Row,>({ isInitiallyMounted, ...props }: DeferredDataTableProps<Row>) => (
    <DeferredMount
        isInitiallyMounted={isInitiallyMounted}
        style={{ height: HEAD_HEIGHT_PX + props.rows.length * ROW_HEIGHT_PX - MISSING_LAST_LINE_PX }}>
        <DataTable {...props} />
    </DeferredMount>
)
