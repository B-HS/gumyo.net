'use client'

import { createContext, use } from 'react'
import type { PageSpot } from '@entities/memo/page/page-placement'

export type PageDragState = {
    /** The pages under the pointer, which is none where nothing is dragged. */
    draggedIds: readonly string[]
    /** Where they would go. */
    target: { pageId: string; spot: PageSpot } | null
}

export const IDLE_DRAG: PageDragState = { draggedIds: [], target: null }

export const PageDragContext = createContext(IDLE_DRAG)

export const usePageDragState = () => use(PageDragContext)
