'use client'

import { useState } from 'react'

/**
 * Chosen rows of the page that is shown. A row that leaves the list, for example after it was deleted, is no longer chosen.
 * @param rowIds - ids of the rows on the page
 */
export const useRowSelection = (rowIds: readonly string[]) => {
    const [chosenIds, setChosenIds] = useState<readonly string[]>([])

    const selectedIds = rowIds.filter((rowId) => chosenIds.includes(rowId))
    const isAllSelected = rowIds.length > 0 && selectedIds.length === rowIds.length

    const toggle = (rowId: string, isSelected: boolean) =>
        setChosenIds(isSelected ? [...selectedIds, rowId] : selectedIds.filter((selectedId) => selectedId !== rowId))

    const toggleAll = (isSelected: boolean) => setChosenIds(isSelected ? rowIds : [])

    const clear = () => setChosenIds([])

    return { selectedIds, isAllSelected, toggle, toggleAll, select: setChosenIds, clear }
}

export type RowSelection = ReturnType<typeof useRowSelection>
