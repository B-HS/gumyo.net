'use client'

import { createContext, type ReactNode, use } from 'react'
import type { XmlElement } from 'yjs'

export type SyncedTextOptions = { block: XmlElement; sourcePageId: string; label: string; isEditable: boolean }

export type SyncedPlace = {
    /** The memo that the text belongs to. */
    pageId: string
    isEditable: boolean
    /** Shows the text of an original, which can be written in here as well. */
    renderText: (options: SyncedTextOptions) => ReactNode
}

/** What a synced block may do where it stands. Without it, as in an earlier version or inside another synced block, a copy only names its original. */
export const SyncedPlaceContext = createContext<SyncedPlace | null>(null)

export const useSyncedPlace = () => use(SyncedPlaceContext)
