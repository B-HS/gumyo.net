import type { MemoPage } from '@entities/memo/page/page.schema'
import {
    createFolderRows,
    findFolderOf,
    groupFoldersByParent,
    isDatabase,
    isFolder,
    isWithinFolder,
    type MemoPageMap,
} from '@entities/memo/page/page-tree'
import type { FolderPickerItem } from '@features/folder-picker/folder-picker'

type MoveItemsOptions = { rootName: string; getName: (folder: MemoPage) => string }

/** Every folder that `page` can go to. Only a folder and a database can go to the top, and it cannot go into itself. Where the page is now is blocked. */
export const createMoveItems = (pages: MemoPageMap, page: MemoPage, { rootName, getName }: MoveItemsOptions): readonly FolderPickerItem[] => {
    const canMoveToTop = isFolder(page) || isDatabase(page)
    const currentFolderId = findFolderOf(pages, page)?.id ?? null
    const rows = createFolderRows(groupFoldersByParent(pages), () => true, null, canMoveToTop ? 1 : 0)
    const folders = rows.map(({ folder, depth }) => ({
        id: folder.id,
        name: getName(folder),
        depth,
        isDisabled: folder.id === currentFolderId || folder.id === page.id || isWithinFolder(pages, folder, page.id),
    }))

    return canMoveToTop ? [{ id: null, name: rootName, depth: 0, isDisabled: currentFolderId === null }, ...folders] : folders
}
