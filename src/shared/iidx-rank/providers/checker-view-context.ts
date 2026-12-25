import { createContext, type RefObject } from 'react'
import type { CheckerView } from '@shared/iidx-rank/constants/checker'

export type CheckerViewContextValue = {
    view: CheckerView
    updateView: (changes: Partial<CheckerView>) => void
    resetFilters: () => void
    scrollTopRef: RefObject<number>
}

export const CheckerViewContext = createContext<CheckerViewContextValue | null>(null)
