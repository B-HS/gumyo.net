'use client'

import { createContext, type ReactNode, use } from 'react'
import type { MemoPage } from '@entities/memo/page/page.schema'

export type EmbeddedDatabasePlace = {
    pageId: string
    blockId: string
    database: MemoPage
    isEditable: boolean
    /** Stands there as long as the block has no views. */
    fallback: ReactNode
}

/** Draws the views of a database in a text. The editor does not know them, so the screen around it brings them along. */
export const EmbeddedDatabaseContext = createContext<((place: EmbeddedDatabasePlace) => ReactNode) | null>(null)

export const useEmbeddedDatabase = () => use(EmbeddedDatabaseContext)
