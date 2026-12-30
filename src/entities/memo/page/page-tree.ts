import { comparePositions, createPositionAfter } from '@entities/memo/page/page-position'
import type { MemoPage } from '@entities/memo/page/page.schema'

export type MemoPageMap = ReadonlyMap<string, MemoPage>

export type MemoFolderRow = {
    folder: MemoPage
    depth: number
    hasChildren: boolean
    isExpanded: boolean
    position: number
    siblingCount: number
}

export type MemoTreeAction = { type: 'focus' | 'toggle'; folderId: string }

const NOTES_FOLDER_NAME = 'notes'

export const isFolder = ({ kind }: MemoPage) => kind === 'folder'

export const isDatabase = ({ kind }: MemoPage) => kind === 'database'

/** Whether a page is in the space of the user, and not in that of somebody who shares it. */
export const isOwn = ({ share }: MemoPage) => share === null

/** A memo of its own, which belongs in the lists of memos. The rows of a database only belong there. */
export const isMemo = ({ kind, sourceId }: MemoPage) => kind === 'page' && sourceId === null

/** A memo that others are made of. Those of a database only make its rows. */
export const isMemoTemplate = (page: MemoPage) => isMemo(page) && page.isTemplate && page.trashedAt === null

export const isSmartFolder = ({ kind }: MemoPage) => kind === 'smart_folder'

/** Whether a page belongs in the lists, which is neither in the trash nor in the archive, and no template for others. */
export const isListed = ({ trashedAt, archivedAt, isTemplate }: MemoPage) => trashedAt === null && archivedAt === null && !isTemplate

const byPosition = (left: MemoPage, right: MemoPage) => comparePositions(left.position, right.position) || comparePositions(left.id, right.id)

const groupByShownParent = (pages: MemoPageMap, isShown: (page: MemoPage) => boolean) => {
    const folders = [...pages.values()].filter((page) => isShown(page) && isListed(page)).toSorted(byPosition)
    const folderIds = new Set(folders.map(({ id }) => id))
    return Map.groupBy(folders, ({ parentId }) => listWayUp(pages, parentId).find(({ id }) => folderIds.has(id))?.id ?? null)
}

/** Every folder that is shown, in the order of its neighbors. One whose parent is not shown, such as a database in a memo, goes to the next place above it, so that none gets out of reach. */
export const groupFoldersByParent = (pages: MemoPageMap) => groupByShownParent(pages, (page) => isFolder(page) && isOwn(page))

/** The same with the databases, which stand among the folders. */
export const groupPlacesByParent = (pages: MemoPageMap) => groupByShownParent(pages, (page) => (isFolder(page) || isDatabase(page)) && isOwn(page))

/** The folders and the databases of others that the user may see. */
export const groupReceivedPlaces = (pages: MemoPageMap) => groupByShownParent(pages, (page) => (isFolder(page) || isDatabase(page)) && !isOwn(page))

/** The folders of the one who shares a page, as far as the user may see them. */
export const groupFoldersOfSpace = (pages: MemoPageMap, spaceId: string) =>
    groupByShownParent(pages, (page) => isFolder(page) && page.share?.spaceId === spaceId)

export type MemoFolderGroups = ReturnType<typeof groupFoldersByParent>

export const createFolderRows = (
    groups: MemoFolderGroups,
    isOpen: (folderId: string) => boolean,
    parentId: string | null = null,
    depth = 0,
): readonly MemoFolderRow[] => {
    const siblings = groups.get(parentId) ?? []

    return siblings.flatMap((folder, index) => {
        const hasChildren = groups.has(folder.id)
        const isExpanded = hasChildren && isOpen(folder.id)
        const row = { folder, depth, hasChildren, isExpanded, position: index + 1, siblingCount: siblings.length }
        return isExpanded ? [row, ...createFolderRows(groups, isOpen, folder.id, depth + 1)] : [row]
    })
}

/** The page and what is above it, beginning with the page. A circle in broken data ends the way. */
export const listWayUp = (pages: MemoPageMap, pageId: string | null, way: readonly MemoPage[] = []): readonly MemoPage[] => {
    const page = pageId === null ? undefined : pages.get(pageId)
    return page === undefined || way.includes(page) ? way : listWayUp(pages, page.parentId, [...way, page])
}

export const findFolderOf = (pages: MemoPageMap, page: MemoPage) => listWayUp(pages, page.parentId).find(isFolder) ?? null

/** The folder or the database that a page is in. */
export const findPlaceOf = (pages: MemoPageMap, page: MemoPage) =>
    listWayUp(pages, page.parentId).find((other) => isFolder(other) || isDatabase(other)) ?? null

/** The folder that takes new memos. Every user has it, and it cannot be renamed, moved or deleted. */
export const isNotesFolder = ({ systemName }: MemoPage) => systemName === NOTES_FOLDER_NAME

export const findNotesFolder = (pages: MemoPageMap) => [...pages.values()].find(isNotesFolder) ?? null

export const isWithinFolder = (pages: MemoPageMap, page: MemoPage, folderId: string) =>
    listWayUp(pages, page.parentId).some(({ id }) => id === folderId)

/** Counts the pages in every folder, those of the folders below it included, and the rows of every database. */
export const countPagesByFolder = (pages: MemoPageMap): ReadonlyMap<string, number> => {
    const counts = new Map<string, number>()
    pages.forEach((page) => {
        if (page.kind !== 'page' || !isListed(page)) return
        if (page.sourceId !== null) {
            if (page.parentId !== null) counts.set(page.parentId, (counts.get(page.parentId) ?? 0) + 1)
            return
        }
        listWayUp(pages, page.parentId)
            .filter(isFolder)
            .forEach(({ id }) => counts.set(id, (counts.get(id) ?? 0) + 1))
    })
    return counts
}

/** Smart folders have no place in the tree. */
export const listSmartFolders = (pages: MemoPageMap) =>
    [...pages.values()].filter((page) => isSmartFolder(page) && isListed(page)).toSorted(byPosition)

export const createLastPosition = (pages: MemoPageMap, parentId: string | null) => {
    const positions = [...pages.values()].filter((page) => page.parentId === parentId).map(({ position }) => position)
    return createPositionAfter(positions.toSorted(comparePositions).at(-1) ?? null)
}

export const createLastFavoritePosition = (pages: MemoPageMap) => {
    const positions = [...pages.values()].flatMap(({ favoritePosition }) => favoritePosition ?? [])
    return createPositionAfter(positions.toSorted(comparePositions).at(-1) ?? null)
}

/** The memos that stand beside one in its folder, itself included. */
export const listSiblings = (pages: MemoPageMap, page: MemoPage) =>
    isMemo(page) && isListed(page) ? [...pages.values()].filter((other) => isMemo(other) && isListed(other) && other.parentId === page.parentId) : []

const focusRow = (row: MemoFolderRow | undefined): MemoTreeAction | null => (row ? { type: 'focus', folderId: row.folder.id } : null)

/** What a key does on a row of the folder tree, or `null` when the browser should handle it. */
export const resolveTreeKey = (rows: readonly MemoFolderRow[], folderId: string, key: string): MemoTreeAction | null => {
    const index = rows.findIndex(({ folder }) => folder.id === folderId)
    const row = rows[index]
    if (row === undefined) return null

    switch (key) {
        case 'ArrowDown':
            return focusRow(rows[index + 1])
        case 'ArrowUp':
            return focusRow(rows[index - 1])
        case 'Home':
            return focusRow(rows[0])
        case 'End':
            return focusRow(rows.at(-1))
        case 'ArrowRight':
            if (!row.hasChildren) return null
            return row.isExpanded ? focusRow(rows[index + 1]) : { type: 'toggle', folderId }
        case 'ArrowLeft':
            if (row.isExpanded) return { type: 'toggle', folderId }
            return focusRow(rows.slice(0, index).findLast(({ depth }) => depth < row.depth))
        default:
            return null
    }
}
