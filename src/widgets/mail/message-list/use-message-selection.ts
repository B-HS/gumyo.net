'use client'

import { useState } from 'react'

type UseMessageSelectionOptions = {
    messageIds: number[]
    /** Names the list. The selection ends when it changes. */
    listKey: string
}

/** Holds the messages picked in a list. `selectedIds` leaves out the ones that are no longer in `messageIds`. */
export const useMessageSelection = ({ messageIds, listKey }: UseMessageSelectionOptions) => {
    const [selectionListKey, setSelectionListKey] = useState(listKey)
    const [isSelectionMode, setIsSelectionMode] = useState(false)
    const [pickedIds, setPickedIds] = useState<ReadonlySet<number>>(new Set())
    const [isSelectAllFocused, setIsSelectAllFocused] = useState(false)

    const end = (isFocusKept: boolean) => {
        setIsSelectAllFocused(isFocusKept)
        setIsSelectionMode(false)
        setPickedIds(new Set())
    }

    if (selectionListKey !== listKey) {
        setSelectionListKey(listKey)
        end(false)
    }

    const selectedIds = messageIds.filter((id) => pickedIds.has(id))

    const selectAll = () => setPickedIds(new Set(messageIds))

    return {
        isSelectionMode,
        selectedIds,
        isSelectAllFocused,
        isPicked: (messageId: number) => pickedIds.has(messageId),
        selectAll,
        clear: () => end(true),
        startWith: (messageId: number) => {
            setIsSelectAllFocused(false)
            setIsSelectionMode(true)
            setPickedIds(new Set([messageId]))
        },
        startWithAll: () => {
            if (messageIds.length === 0) return
            setIsSelectAllFocused(true)
            setIsSelectionMode(true)
            selectAll()
        },
        toggle: (messageId: number) => {
            const nextIds = pickedIds.has(messageId) ? selectedIds.filter((id) => id !== messageId) : [...selectedIds, messageId]
            if (nextIds.length === 0) {
                end(false)
                return
            }
            setPickedIds(new Set(nextIds))
        },
    }
}
