import type { DriveItem, DriveSelection } from '@entities/drive/drive.type'

export const getItemId = (item: DriveItem) => (item.kind === 'folder' ? item.data.id : String(item.data.id))

export const getItemName = (item: DriveItem) => (item.kind === 'folder' ? item.data.name : item.data.originalName)

export const isImageAsset = (item: DriveItem) => item.kind === 'asset' && item.data.mimeType.startsWith('image/')

export const toDriveSelection = (items: readonly DriveItem[]): DriveSelection => ({
    assetIds: items.flatMap(({ kind, data }) => (kind === 'asset' ? [data.id] : [])),
    folderIds: items.flatMap(({ kind, data }) => (kind === 'folder' ? [data.id] : [])),
})

/**
 * Splits a selection into parts of at most `size` items, with all folders before the files.
 * @param size - at most `DRIVE_ITEMS_LIMIT`
 */
export const splitDriveSelection = ({ assetIds, folderIds }: DriveSelection, size: number): DriveSelection[] =>
    Array.from({ length: Math.ceil((folderIds.length + assetIds.length) / size) }, (_, index) => {
        const start = index * size
        const toAssetIndex = (position: number) => Math.max(position - folderIds.length, 0)

        return {
            assetIds: assetIds.slice(toAssetIndex(start), toAssetIndex(start + size)),
            folderIds: folderIds.slice(start, start + size),
        }
    })
