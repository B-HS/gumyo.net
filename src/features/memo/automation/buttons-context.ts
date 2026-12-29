'use client'

import { createContext, use } from 'react'

export type ButtonPress = {
    automationId: string
    /** The memo or the database that the button belongs to. */
    pageId: string
    /** The row that it is pressed for, unless it stands in a text. */
    rowId: string | null
    /** The block of the text that has the button, and the one before it. */
    block?: { id: string | null; previousId: string | null }
}

export type Buttons = {
    press: (press: ButtonPress) => void
    /** The presses that are still at work, by `getPressKey`. */
    running: ReadonlySet<string>
}

const NOTHING: Buttons = { press: () => undefined, running: new Set() }

export const ButtonsContext = createContext(NOTHING)

export const getPressKey = ({ automationId, rowId }: Pick<ButtonPress, 'automationId' | 'rowId'>) => `${automationId}:${rowId ?? ''}`

export const useButtons = () => use(ButtonsContext)
