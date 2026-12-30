import { canLeavePlace, canTakePages } from '@entities/memo/access/page-rights'
import { comparePositions, createPositionBetween } from '@entities/memo/page/page-position'
import { isDatabase, isFolder, isNotesFolder, isWithinFolder, type MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'

/** Where a page is put with regard to another one. */
export type PageSpot = 'before' | 'inside' | 'after'

export type PagePlacement = { page: MemoPage; parentId: string | null; position: string }

const EDGE_RATIO = 0.25

const isPlace = (page: MemoPage) => isFolder(page) || isDatabase(page)

const listNeighbors = (pages: MemoPageMap, { id, parentId }: MemoPage, movedId: string) =>
    [...pages.values()]
        .filter((other) => other.id === id || (other.parentId === parentId && other.id !== movedId && other.trashedAt === null))
        .toSorted((left, right) => comparePositions(left.position, right.position) || comparePositions(left.id, right.id))

/** Whether a page can go into a folder, or with `null` to the top. It stays with its owner, and does not go into itself. */
export const canGoInto = (pages: MemoPageMap, page: MemoPage, folderId: string | null) => {
    if (!canLeavePlace(pages, page) || isNotesFolder(page)) return false
    if (folderId === null) return page.share === null && isPlace(page)
    const folder = pages.get(folderId)
    return (
        folder !== undefined &&
        isFolder(folder) &&
        canTakePages(folder) &&
        folder.share?.spaceId === page.share?.spaceId &&
        folder.id !== page.id &&
        !isWithinFolder(pages, folder, page.id)
    )
}

/** Puts a folder or a database next to another one. `null` where it cannot go. */
export const placeBeside = (pages: MemoPageMap, page: MemoPage, target: MemoPage, spot: Exclude<PageSpot, 'inside'>): PagePlacement | null => {
    const isMoved = page.parentId !== target.parentId
    if (page.id === target.id || !isPlace(page) || isNotesFolder(page)) return null
    if (isMoved ? !canGoInto(pages, page, target.parentId) : !canLeavePlace(pages, page)) return null

    const neighbors = listNeighbors(pages, target, page.id)
    const index = neighbors.findIndex(({ id }) => id === target.id) + (spot === 'after' ? 1 : 0)
    const [former, next] = [neighbors[index - 1], neighbors[index]]
    const last = former?.position ?? null
    const first = next === undefined || next.position === last ? null : next.position
    return { page, parentId: target.parentId, position: createPositionBetween(last, first) }
}

/** The folder one step above or below in the tree, next to which `page` goes. */
export const findStep = (siblings: readonly MemoPage[], page: MemoPage, step: 1 | -1) => {
    const index = siblings.findIndex(({ id }) => id === page.id)
    return index === -1 ? null : (siblings[index + step] ?? null)
}

/** Which of the spots of a row the pointer is on. Only a folder has the one in the middle. */
export const findSpot = (ratio: number, canBeside: boolean, canInside: boolean): PageSpot | null => {
    if (!canBeside) return canInside ? 'inside' : null
    if (!canInside) return ratio < 0.5 ? 'before' : 'after'
    if (ratio < EDGE_RATIO) return 'before'
    return ratio > 1 - EDGE_RATIO ? 'after' : 'inside'
}
