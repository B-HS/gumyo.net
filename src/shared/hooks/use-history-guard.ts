'use client'

import { useEffect, useEffectEvent } from 'react'
import { addHistoryMoveHandler } from '@shared/lib/history-gate'

type NavigationApiWindow = Window & { navigation?: EventTarget & { currentEntry: Pick<NavigationHistoryEntry, 'index'> | null } }

export type HistoryGuardOptions = {
    isEnabled: boolean
    /** Called after the address is put back. `proceed` repeats the move that was stopped. */
    onBlock: (proceed: () => void) => void
}

const BACK_ONE_STEP = -1

const readNavigation = () => {
    const { navigation }: NavigationApiWindow = window
    return navigation
}

const readHistoryPlace = () => ({
    page: `${window.location.pathname}${window.location.search}`,
    index: readNavigation()?.currentEntry?.index,
})

const isTraversal = (event: Event) => 'navigationType' in event && event.navigationType === 'traverse'

/**
 * Stops the back and forward buttons of the browser while `isEnabled` is true, as long as they stay inside the app.
 * The router never sees the stopped move, so the screen keeps its input.
 * A browser without the Navigation API cannot tell the direction, and there every move counts as one step back.
 */
export const useHistoryGuard = ({ isEnabled, onBlock }: HistoryGuardOptions) => {
    const handleBlock = useEffectEvent(onBlock)

    useEffect(() => {
        if (!isEnabled) return

        const navigation = readNavigation()
        let guarded = readHistoryPlace()
        let isProceeding = false

        const handleEntryChange = (event: Event) => {
            if (!isTraversal(event)) guarded = readHistoryPlace()
        }

        const handleMove = () => {
            const moved = readHistoryPlace()

            if (isProceeding) {
                isProceeding = false
                guarded = moved
                return false
            }

            if (moved.page === guarded.page) {
                const isPutBack = moved.index === guarded.index
                guarded = moved
                return isPutBack
            }

            const steps = moved.index === undefined || guarded.index === undefined ? BACK_ONE_STEP : moved.index - guarded.index
            window.history.go(-steps)
            handleBlock(() => {
                isProceeding = true
                window.history.go(steps)
            })
            return true
        }

        const removeHandler = addHistoryMoveHandler(handleMove)
        navigation?.addEventListener('currententrychange', handleEntryChange)
        return () => {
            removeHandler()
            navigation?.removeEventListener('currententrychange', handleEntryChange)
        }
    }, [isEnabled])
}
