'use client'

import { useContext } from 'react'
import { CheckerViewContext } from '@shared/iidx-rank/providers/checker-view-context'

export const useCheckerView = () => {
    const context = useContext(CheckerViewContext)
    if (!context) throw new Error('CheckerViewProvider is missing.')

    return context
}
