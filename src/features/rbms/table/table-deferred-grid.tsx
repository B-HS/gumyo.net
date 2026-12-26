'use client'

import type { FC } from 'react'
import { DeferredMount } from '@features/rbms/deferred-mount/deferred-mount'
import { TableChartGrid, type TableChartGridProps } from '@features/rbms/table/table-chart-grid'

export type TableDeferredGridProps = TableChartGridProps & { isInitiallyMounted?: boolean }

const CARD_HEIGHT_PX = 56
const GRID_GAP_PX = 1
const GRID_COLUMNS = [2, 3, 4, 5, 6] as const

const getGridHeight = (entryCount: number, columns: number) => {
    const rowCount = Math.ceil(entryCount / columns)
    return rowCount * CARD_HEIGHT_PX + Math.max(rowCount - 1, 0) * GRID_GAP_PX
}

/** `TableChartGrid` that draws its cards once it comes near the visible area. Until then its place is as high as the cards at every width. */
export const TableDeferredGrid: FC<TableDeferredGridProps> = ({ isInitiallyMounted, ...gridProps }) => (
    <DeferredMount
        isInitiallyMounted={isInitiallyMounted}
        style={Object.fromEntries(
            GRID_COLUMNS.map((columns) => [`--grid-height-${columns}`, `${getGridHeight(gridProps.entries.length, columns)}px`]),
        )}
        className='h-(--grid-height-2) bg-card sm:h-(--grid-height-3) lg:h-(--grid-height-4) xl:h-(--grid-height-5) 2xl:h-(--grid-height-6)'>
        <TableChartGrid {...gridProps} />
    </DeferredMount>
)
