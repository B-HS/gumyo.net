'use client'

import type { PointerEvent } from 'react'
import { type BarChange, createBarValues, type DateSource, type RowBar } from '@entities/memo/database/row-bars'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useDayDrag } from '@features/memo/database-view/use-day-drag'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

/** Moves the bars of rows, which writes their dates. */
export const useBarDrag = (dates: DateSource | null, findDay: (point: { x: number; y: number }) => number | null) => {
    const store = useMemoStore()
    const { startDrag, draggedId, preview, handleClickCapture } = useDayDrag(findDay)

    const moveRow = (page: MemoPage, change: BarChange) => {
        const values = dates === null ? {} : createBarValues(page, dates, change)
        if (change.days !== 0 && Object.keys(values).length > 0) store.change({ type: 'value.set', pageId: page.id, values })
    }

    return {
        moveRow,
        startDrag: (event: PointerEvent<HTMLElement>, page: MemoPage, kind: BarChange['kind']) =>
            startDrag(event, page.id, kind, (change) => moveRow(page, change)),
        draggedId,
        preview: <Bar extends RowBar>(bar: Bar): Bar => preview(bar.page.id, bar),
        handleClickCapture,
    }
}
