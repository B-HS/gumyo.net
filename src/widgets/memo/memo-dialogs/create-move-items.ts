import { canTakePages } from '@entities/memo/access/page-rights'
import type { MemoPage } from '@entities/memo/page/page.schema'
import {
    createFolderRows,
    findFolderOf,
    groupFoldersByParent,
    groupFoldersOfSpace,
    isDatabase,
    isFolder,
    isWithinFolder,
    type MemoPageMap,
} from '@entities/memo/page/page-tree'
import type { FolderPickerItem } from '@features/folder-picker/folder-picker'

type MoveItemsOptions = { rootName: string; getName: (folder: MemoPage) => string }

/** Every folder that `moved` can go to together. Only folders and databases can go to the top, and none goes into itself. A page of somebody else stays with its owner. Where all of them are now is blocked. */
export const createMoveItems = (
    pages: MemoPageMap,
    moved: readonly MemoPage[],
    { rootName, getName }: MoveItemsOptions,
): readonly FolderPickerItem[] => {
    const share = moved[0]?.share ?? null
    const canMoveToTop = moved.every((page) => page.share === null && (isFolder(page) || isDatabase(page)))
    const groups = share === null ? groupFoldersByParent(pages) : groupFoldersOfSpace(pages, share.spaceId)
    const isPlaceOfAll = (folderId: string | null) => moved.every((page) => (findFolderOf(pages, page)?.id ?? null) === folderId)
    const rows = createFolderRows(groups, () => true, null, canMoveToTop ? 1 : 0)
    const folders = rows.map(({ folder, depth }) => ({
        id: folder.id,
        name: getName(folder),
        depth,
        isDisabled: isPlaceOfAll(folder.id) || !canTakePages(folder) || moved.some(({ id }) => folder.id === id || isWithinFolder(pages, folder, id)),
    }))

    return canMoveToTop ? [{ id: null, name: rootName, depth: 0, isDisabled: isPlaceOfAll(null) }, ...folders] : folders
}
