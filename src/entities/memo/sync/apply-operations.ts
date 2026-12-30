import type { MemoSourceMap, MemoViewMap } from '@entities/memo/database/database-parts'
import { changeRelations } from '@entities/memo/database/relation-change'
import type { MemoValueChanges, MemoValues } from '@entities/memo/database/value.schema'
import { createPositionAfter } from '@entities/memo/page/page-position'
import { createLastPosition, findNotesFolder, isWithinFolder, type MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { MemoOperation, QueuedOperation } from '@entities/memo/sync/operation.type'

type Create = Extract<MemoOperation, { type: 'page.create' }>

const changeValues = (values: MemoValues, changes: MemoValueChanges): MemoValues =>
    Object.fromEntries(Object.entries({ ...values, ...changes }).flatMap(([id, value]) => (value === null ? [] : [[id, value]])))

/** A row that goes somewhere else is a memo like the others from then on. */
const leaveSource = ({ parentId }: MemoPage, nextParentId: string | null) => (parentId === nextParentId ? {} : { sourceId: null, itemNumber: null })

const createPage = (
    { page: { parentId = null, position = createPositionAfter(null), filter = null, sourceId, values = {}, isTemplate = false, ...page } }: Create,
    changedAt: string,
    userId: string | null,
    share: MemoPage['share'],
): MemoPage => ({
    ...page,
    parentId,
    position,
    icon: null,
    cover: null,
    filter,
    sourceId: sourceId ?? null,
    values: changeValues({}, values),
    itemNumber: null,
    isTemplate,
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
    isShared: false,
    share,
    encryption: null,
    documentRevision: null,
    snippet: null,
    digest: null,
    tags: [],
    createdBy: userId,
    updatedBy: userId,
    ownerId: null,
    verification: null,
    visitedAt: null,
    notify: null,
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

/** The new page, and the rows on the other side of its relations. */
const listCreated = (pages: MemoPageMap, sources: MemoSourceMap, page: MemoPage): readonly MemoPage[] => {
    const related = Object.entries(page.values).flatMap(([id, value]) =>
        'relation' in value ? [[id, { add: value.relation, remove: [] }] as const] : [],
    )
    if (related.length === 0) return [page]
    const values = Object.fromEntries(Object.entries(page.values).filter(([, value]) => !('relation' in value)))
    return changeRelations(new Map([...pages, [page.id, { ...page, values }]]), sources, page, Object.fromEntries(related))
}

const listChanged = (
    pages: MemoPageMap,
    { operation, changedAt }: QueuedOperation,
    sources: MemoSourceMap,
    userId: string | null,
): readonly MemoPage[] => {
    if (operation.type === 'page.create') {
        if (pages.has(operation.page.id)) return []
        const parent = operation.page.parentId == null ? undefined : pages.get(operation.page.parentId)
        const page = createPage(operation, changedAt, userId, parent?.share ?? null)
        if (!isGone(pages, page.parentId)) return listCreated(pages, sources, page)
        const parentId = findNotesFolder(pages)?.id ?? null
        return [{ ...page, parentId, share: null, position: createLastPosition(pages, parentId) }]
    }

    if (!('pageId' in operation)) return []
    const page = pages.get(operation.pageId)
    if (page === undefined) return []

    switch (operation.type) {
        case 'page.update': {
            const { verification, ...changes } = operation.changes
            const isRenamed = changes.title !== undefined && changes.title !== page.title
            const checked = verification == null ? null : { until: verification.until, by: userId, at: changedAt }
            return [
                {
                    ...page,
                    ...changes,
                    ...(verification === undefined ? {} : { verification: checked }),
                    ...(isRenamed ? { updatedAt: changedAt, updatedBy: userId } : {}),
                },
            ]
        }
        case 'value.set':
            return [{ ...page, values: changeValues(page.values, operation.values), updatedAt: changedAt, updatedBy: userId }]
        case 'relation.change':
            return changeRelations(pages, sources, page, operation.values)
        case 'page.move':
            return [{ ...page, ...leaveSource(page, operation.parentId), parentId: operation.parentId, position: operation.position }]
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

/** Shows what the pages look like once the hub has carried out the waiting changes of a user. It follows the rules of the hub, whose answer replaces the guess. */
export const applyOperations = (
    pages: MemoPageMap,
    queue: readonly QueuedOperation[],
    sources: MemoSourceMap = new Map(),
    userId: string | null = null,
): MemoPageMap =>
    queue.reduce<MemoPageMap>((current, queued) => {
        const changed = listChanged(current, queued, sources, userId)
        return changed.length === 0 ? current : new Map([...current, ...changed.map((page) => [page.id, page] as const)])
    }, pages)

/** The same for the views of databases. */
export const applyViewOperations = (views: MemoViewMap, queue: readonly QueuedOperation[]): MemoViewMap =>
    queue.reduce<MemoViewMap>((current, { operation }) => {
        const view = 'viewId' in operation ? current.get(operation.viewId) : undefined
        if (view === undefined || !('viewId' in operation)) return current
        const changed = operation.type === 'view.update' ? { ...view, ...operation.changes } : { ...view, preference: operation.preference }
        return new Map([...current, [view.id, changed]])
    }, views)
