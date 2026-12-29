'use client'

import { ArrowLeftToLine, ArrowRightToLine, CalendarMinus, CalendarPlus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { BarChange } from '@entities/memo/database/row-bars'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'

/** Adds to the menu of a row what dragging its bar does, for fingers and the keyboard. */
export const useBarActions = (moveRow: (page: MemoPage, change: BarChange) => void) => {
    const t = useTranslations('memo')

    return (page: MemoPage, actions: readonly MemoAction[], canMove: boolean): readonly MemoAction[] => {
        if (!canMove) return actions
        return [
            ...actions.slice(0, 1),
            { key: 'sooner', label: t('database.barSooner'), icon: <ArrowLeftToLine />, onSelect: () => moveRow(page, { kind: 'move', days: -1 }) },
            { key: 'later', label: t('database.barLater'), icon: <ArrowRightToLine />, onSelect: () => moveRow(page, { kind: 'move', days: 1 }) },
            { key: 'longer', label: t('database.barLonger'), icon: <CalendarPlus />, onSelect: () => moveRow(page, { kind: 'end', days: 1 }) },
            { key: 'shorter', label: t('database.barShorter'), icon: <CalendarMinus />, onSelect: () => moveRow(page, { kind: 'end', days: -1 }) },
            ...actions.slice(1),
        ]
    }
}
