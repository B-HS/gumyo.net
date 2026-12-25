import type { DriveFolder, DriveItem } from '@entities/drive/drive.type'
import type { FolderPickerItem } from '@features/folder-picker/folder-picker'

type PickerFolder = Pick<DriveFolder, 'id' | 'name' | 'parentId'>
type CreateFolderPickerItemsOptions = { rootName: string; movedItems?: readonly DriveItem[] }

const getParentId = ({ kind, data }: DriveItem) => (kind === 'folder' ? data.parentId : data.folderId)

/**
 * Turns every folder into the rows of `FolderPicker`, with the top level first and each folder followed by its children in the given order.
 * A folder whose parent is not in the list goes under the top level.
 * With `movedItems`, the moved folders, everything inside them and the folder that already holds all of the items are disabled.
 */
export const createFolderPickerItems = (
    folders: readonly PickerFolder[],
    { rootName, movedItems = [] }: CreateFolderPickerItemsOptions,
): FolderPickerItem[] => {
    const folderIds = new Set(folders.map(({ id }) => id))
    const toKnownId = (id: string | null) => (id !== null && folderIds.has(id) ? id : null)
    const childrenByParentId = Map.groupBy(folders, ({ parentId }) => toKnownId(parentId))
    const movedFolderIds = new Set(movedItems.flatMap(({ kind, data }) => (kind === 'folder' ? [data.id] : [])))
    const isCurrentPlace = (id: string | null) => movedItems.length > 0 && movedItems.every((item) => toKnownId(getParentId(item)) === id)

    const listChildren = (parentId: string | null, depth: number, isInsideMoved: boolean): FolderPickerItem[] =>
        (childrenByParentId.get(parentId) ?? []).flatMap(({ id, name }) => {
            const isMoved = isInsideMoved || movedFolderIds.has(id)

            return [{ id, name, depth, isDisabled: isMoved || isCurrentPlace(id) }, ...listChildren(id, depth + 1, isMoved)]
        })

    return [{ id: null, name: rootName, depth: 0, isDisabled: isCurrentPlace(null) }, ...listChildren(null, 1, false)]
}
