'use client'

import { type FC, type PropsWithChildren, useRef, useState } from 'react'
import { type CheckerView, DEFAULT_CHECKER_FILTERS, DEFAULT_CHECKER_VIEW } from '@shared/iidx-rank/constants/checker'
import { CheckerViewContext } from '@shared/iidx-rank/providers/checker-view-context'

export const CheckerViewProvider: FC<PropsWithChildren> = ({ children }) => {
    const scrollTopRef = useRef(0)
    const [view, setView] = useState(DEFAULT_CHECKER_VIEW)

    const updateView = (changes: Partial<CheckerView>) => setView((current) => ({ ...current, ...changes }))
    const resetFilters = () => updateView(DEFAULT_CHECKER_FILTERS)

    return <CheckerViewContext.Provider value={{ view, updateView, resetFilters, scrollTopRef }}>{children}</CheckerViewContext.Provider>
}
