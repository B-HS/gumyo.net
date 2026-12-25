import type { ReactElement, ReactNode } from 'react'
import type { DriveAsset, DriveItem } from '@entities/drive/drive.type'
import type { useItemPress } from '@features/storage/item-press/use-item-press'
import type { SelectMode } from '@features/storage/store/storage-store'

/** What the grid and the list share. The caller keeps the state, so both show the same selection. */
export type ItemViewProps = {
    items: readonly DriveItem[]
    selectedIds: ReadonlySet<string>
    isMobile: boolean
    renderMenu: (item: DriveItem, trigger: ReactElement) => ReactNode
    readState: Parameters<typeof useItemPress>[0]['readState']
    getDraggedItems: (item: DriveItem) => readonly DriveItem[]
    canDropInto: (folderId: string) => boolean
    onSelect: (item: DriveItem, mode: SelectMode) => void
    onOpenFolder: (folderId: string) => void
    onOpenDetail: (item: DriveItem) => void
    onCloseDetail: (item: DriveItem) => void
    onPreview: (asset: DriveAsset) => void
}

export type ItemViewItemProps = Omit<ItemViewProps, 'items'> & { item: DriveItem }
