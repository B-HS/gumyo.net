'use client'

import { createContext, useContext } from 'react'

export type NumberMode = 'winning' | 'mine'

export type NumberSelectionValue = {
    mode: NumberMode
    focusedNumber: number | null
    myNumbers: number[]
    setMode: (mode: NumberMode) => void
    toggleNumber: (number: number) => void
    selectWinningNumber: (number: number) => void
    clear: () => void
}

export const NumberSelectionContext = createContext<NumberSelectionValue | null>(null)

export const useNumberSelection = () => {
    const selection = useContext(NumberSelectionContext)
    if (selection === null) throw new Error('useNumberSelection must be used inside NumberSelectionProvider')

    return selection
}
