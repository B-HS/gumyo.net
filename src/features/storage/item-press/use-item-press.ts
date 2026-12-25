'use client'

import { type MouseEvent, useRef } from 'react'
import type { DriveItem } from '@entities/drive/drive.type'
import type { SelectMode } from '@features/storage/store/storage-store'
import { useDoubleClick } from '@features/storage/use-double-click/use-double-click'

type UseItemPressOptions = {
    pressMode: Extract<SelectMode, 'single' | 'toggle'>
    isMobile: boolean
    isFolder: boolean
    isSelected: boolean
    readState: () => { selectedItems: readonly DriveItem[]; hasDialog: boolean }
    onSelect: (mode: SelectMode) => void
    onOpenFolder: () => void
    onOpenDetail: () => void
    onCloseDetail: () => void
    onPreview?: () => void
}

/**
 * Handles a press on a file or a folder: a press selects and then opens the detail, two presses open the folder or the preview,
 * and a press with Ctrl, Cmd or Shift only selects. On a narrow screen one press opens the folder or the detail at once.
 * @param readState - returns the current state of the store, not the one of the last render
 */
export const useItemPress = ({
    pressMode,
    isMobile,
    isFolder,
    isSelected,
    readState,
    onSelect,
    onOpenFolder,
    onOpenDetail,
    onCloseDetail,
    onPreview,
}: UseItemPressOptions) => {
    const pressedSelectionRef = useRef<readonly DriveItem[] | null>(null)

    const select = (mode: SelectMode) => {
        const isDeselecting = mode === 'toggle' && isSelected
        onSelect(mode)
        if (isDeselecting) onCloseDetail()
        return !isDeselecting
    }

    const handleSingleClick = () => {
        if (isMobile && isFolder) {
            onOpenFolder()
            return
        }

        const isSelectedNow = select(pressMode)
        pressedSelectionRef.current = isSelectedNow ? readState().selectedItems : null
        if (isMobile && isSelectedNow) onOpenDetail()
    }

    const handleDeferredSingleClick = () => {
        const { selectedItems, hasDialog } = readState()
        if (isMobile || hasDialog || selectedItems !== pressedSelectionRef.current) return
        onOpenDetail()
    }

    const handleDoubleClick = () => {
        if (isMobile) return
        if (pressMode === 'toggle') onSelect('single')
        if (isFolder) {
            onOpenFolder()
            return
        }
        onPreview?.()
    }

    const { onClick } = useDoubleClick({
        onSingleClick: handleSingleClick,
        onDeferredSingleClick: handleDeferredSingleClick,
        onDoubleClick: handleDoubleClick,
    })

    const handleClick = ({ shiftKey, ctrlKey, metaKey }: MouseEvent) => {
        if (!isMobile && shiftKey) {
            select('range')
            return
        }
        if (!isMobile && (ctrlKey || metaKey)) {
            select('toggle')
            return
        }
        onClick()
    }

    return { onClick: handleClick }
}
