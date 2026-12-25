'use client'

import { useDraggable, useDroppable } from '@dnd-kit/core'
import { getItemId, isImageAsset } from '@entities/drive/drive.util'
import { createDropId } from '@features/storage/drag-item/drag-item'
import { useItemPress } from '@features/storage/item-press/use-item-press'
import type { ItemViewItemProps } from '@features/storage/item-view/item-view.type'

const PLACE = 'content'

type UseItemViewOptions = Omit<ItemViewItemProps, 'renderMenu'> & Pick<Parameters<typeof useItemPress>[0], 'pressMode'>

/** Connects one card or row: pressing it, dragging it, and dropping on it when it is a folder. */
export const useItemView = ({
    item,
    pressMode,
    selectedIds,
    isMobile,
    readState,
    getDraggedItems,
    canDropInto,
    onSelect,
    onOpenFolder,
    onOpenDetail,
    onCloseDetail,
    onPreview,
}: UseItemViewOptions) => {
    const id = getItemId(item)
    const isSelected = selectedIds.has(id)
    const isFolder = item.kind === 'folder'
    const viewId = createDropId(PLACE, id)

    const { onClick } = useItemPress({
        pressMode,
        isMobile,
        isFolder,
        isSelected,
        readState,
        onSelect: (mode) => onSelect(item, mode),
        onOpenFolder: () => onOpenFolder(id),
        onOpenDetail: () => onOpenDetail(item),
        onCloseDetail: () => onCloseDetail(item),
        onPreview: () => {
            if (item.kind === 'asset' && isImageAsset(item)) onPreview(item.data)
        },
    })

    const { attributes, listeners, setNodeRef: setDragRef, isDragging } = useDraggable({ id: viewId, data: { items: getDraggedItems(item) } })
    const { setNodeRef: setDropRef, isOver } = useDroppable({ id: viewId, data: { folderId: id }, disabled: !isFolder || !canDropInto(id) })

    return {
        isSelected,
        isDragging,
        isDropTarget: isOver,
        setDragRef,
        setDropRef,
        buttonProps: { ...attributes, ...listeners, onClick, 'data-drive-place': PLACE, 'data-drive-item-id': id },
    }
}
