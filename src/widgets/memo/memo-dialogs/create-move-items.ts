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

/** Every folder that `page` can go to. Only a folder and a database can go to the top, and it cannot go into itself. A page of somebody else stays with its owner. Where the page is now is blocked. */
export const createMoveItems = (pages: MemoPageMap, page: MemoPage, { rootName, getName }: MoveItemsOptions): readonly FolderPickerItem[] => {
    const canMoveToTop = page.share === null && (isFolder(page) || isDatabase(page))
    const groups = page.share === null ? groupFoldersByParent(pages) : groupFoldersOfSpace(pages, page.share.spaceId)
    const currentFolderId = findFolderOf(pages, page)?.id ?? null
    const rows = createFolderRows(groups, () => true, null, canMoveToTop ? 1 : 0)
    const folders = rows.map(({ folder, depth }) => ({
        id: folder.id,
        name: getName(folder),
        depth,
        isDisabled: folder.id === currentFolderId || folder.id === page.id || isWithinFolder(pages, folder, page.id) || !canTakePages(folder),
    }))

    return canMoveToTop ? [{ id: null, name: rootName, depth: 0, isDisabled: currentFolderId === null }, ...folders] : folders
}
