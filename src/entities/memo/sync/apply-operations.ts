import { createPositionAfter } from '@entities/memo/page/page-position'
import { createLastPosition, findNotesFolder, isWithinFolder, type MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { MemoOperation, QueuedOperation } from '@entities/memo/sync/operation.type'

type Create = Extract<MemoOperation, { type: 'page.create' }>

const createPage = (
    { page: { parentId = null, position = createPositionAfter(null), filter = null, ...page } }: Create,
    changedAt: string,
): MemoPage => ({
    ...page,
    parentId,
    position,
    filter,
    style: null,
    systemName: null,
    favoritePosition: null,
    isPinned: false,
    isReadOnly: false,
    archivedAt: null,
    trashedAt: null,
    expiresAt: null,
    trashRootId: null,
    isPublished: false,
    documentRevision: null,
    snippet: null,
    tags: [],
    seq: 0,
    createdAt: changedAt,
    updatedAt: changedAt,
})

const isGone = (pages: MemoPageMap, pageId: string | null) => pageId !== null && (pages.get(pageId)?.trashedAt ?? null) !== null

const listTrashed = (pages: MemoPageMap, page: MemoPage, trashedAt: string) =>
    [...pages.values()]
        .filter((other) => other.trashedAt === null && (other.id === page.id || isWithinFolder(pages, other, page.id)))
        .map((other) => ({ ...other, trashedAt, trashRootId: page.id }))

/** The page and what is below it, as long as it is in the archive for the same reason. */
const listArchivedWith = (pages: MemoPageMap, page: MemoPage) => {
    const children = Map.groupBy(pages.values(), ({ parentId }) => parentId)
    const listFrom = (top: MemoPage): readonly MemoPage[] => [
        top,
        ...(children.get(top.id) ?? []).filter((child) => child.trashedAt === null && child.archivedAt === page.archivedAt).flatMap(listFrom),
    ]
    return listFrom(page)
}

const listRestored = (pages: MemoPageMap, page: MemoPage) => {
    const isPlaceLeft = page.parentId === null || (pages.has(page.parentId) && !isGone(pages, page.parentId))
    const parentId = isPlaceLeft ? page.parentId : (findNotesFolder(pages)?.id ?? null)

    return [...pages.values()]
        .filter((other) => other.trashRootId === page.trashRootId && (other.id === page.id || isWithinFolder(pages, other, page.id)))
        .map((other) => ({ ...other, trashedAt: null, expiresAt: null, trashRootId: null, ...(other.id === page.id ? { parentId } : {}) }))
}

const listChanged = (pages: MemoPageMap, { operation, changedAt }: QueuedOperation): readonly MemoPage[] => {
    if (operation.type === 'page.create') {
        if (pages.has(operation.page.id)) return []
        const page = createPage(operation, changedAt)
        if (!isGone(pages, page.parentId)) return [page]
        const parentId = findNotesFolder(pages)?.id ?? null
        return [{ ...page, parentId, position: createLastPosition(pages, parentId) }]
    }

    const page = pages.get(operation.pageId)
    if (page === undefined) return []

    switch (operation.type) {
        case 'page.update': {
            const isRenamed = operation.changes.title !== undefined && operation.changes.title !== page.title
            return [{ ...page, ...operation.changes, updatedAt: isRenamed ? changedAt : page.updatedAt }]
        }
        case 'page.move':
            return [{ ...page, parentId: operation.parentId, position: operation.position }]
        case 'page.favorite':
            return [{ ...page, favoritePosition: operation.position }]
        case 'page.trash':
            return page.trashedAt === null ? listTrashed(pages, page, changedAt) : []
        case 'page.restore':
            return page.trashedAt === null ? [] : listRestored(pages, page)
        case 'page.archive':
        case 'page.unarchive': {
            const isArchived = operation.type === 'page.archive'
            if (page.trashedAt !== null || (page.archivedAt !== null) === isArchived) return []
            return listArchivedWith(pages, page).map((other) => ({ ...other, archivedAt: isArchived ? changedAt : null }))
        }
    }
}

/** Shows what the pages look like once the hub has carried out the waiting changes. It follows the rules of the hub, whose answer replaces the guess. */
export const applyOperations = (pages: MemoPageMap, queue: readonly QueuedOperation[]): MemoPageMap =>
    queue.reduce<MemoPageMap>((current, queued) => {
        const changed = listChanged(current, queued)
        return changed.length === 0 ? current : new Map([...current, ...changed.map((page) => [page.id, page] as const)])
    }, pages)
