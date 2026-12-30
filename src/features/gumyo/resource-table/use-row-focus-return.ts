'use client'

import { useRef } from 'react'

const TABLE_SELECTOR = '[data-slot=resource-table]'

/**
 * Returns the focus after the dialog of a row closes: to the button that carries `data-row-action={rowId}`, or to the table when the row is gone.
 * The attribute may also stand on an element around the button. Put `contentRef` around the table.
 */
export const useRowFocusReturn = () => {
    const contentRef = useRef<HTMLDivElement>(null)

    const focusTable = () => contentRef.current?.querySelector<HTMLElement>(TABLE_SELECTOR)?.focus()

    const returnFocusToRow = (event: Event, rowId: string | number | undefined) => {
        event.preventDefault()
        const action = contentRef.current?.querySelector<HTMLElement>(`[data-row-action='${CSS.escape(String(rowId))}']`)
        const button = action?.matches('button') ? action : action?.querySelector('button')
        if (button) button.focus()
        else focusTable()
    }

    return { contentRef, focusTable, returnFocusToRow }
}
