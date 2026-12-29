import type { MemoSourceMap, MemoViewMap } from '@entities/memo/database/database-parts'
import { listWayUp, type MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { ReceivedSpace } from '@entities/memo/sync/memo.api'

type DatabaseParts = { sources: MemoSourceMap; views: MemoViewMap }
type ReceivedChanges = { received: readonly ReceivedSpace[]; leftSpaceIds: readonly string[] }

/** The tags of a page belong to its owner, and nobody else has them. */
const createReceivedPages = ({ spaceId, owner, roles, pages, values }: ReceivedSpace) =>
    pages.map((page): MemoPage => ({
        ...page,
        tags: [],
        values: values[page.id] ?? {},
        share: { spaceId, owner, role: roles[page.id] ?? 'viewer' },
    }))

/** Finds what this device takes from the spaces of others, and which pages the user may not see anymore. The hub does not name those, so they are the ones that it has left out. */
export const takeReceived = (known: MemoPageMap, { received, leftSpaceIds }: ReceivedChanges) => {
    const pages = received.flatMap(createReceivedPages)
    const sentIds = new Set(pages.map(({ id }) => id))
    const removedIds = new Set(received.flatMap(({ removed }) => removed))
    const replacedIds = new Set([...leftSpaceIds, ...received.filter(({ isReset }) => isReset).map(({ spaceId }) => spaceId)])

    const all: MemoPageMap = new Map([...known, ...pages.map((page) => [page.id, page] as const)])
    const isGone = ({ id, share }: MemoPage) => {
        if (share === null) return false
        if (replacedIds.has(share.spaceId) && !sentIds.has(id)) return true
        return listWayUp(all, id).some((page) => removedIds.has(page.id))
    }

    return { pages, deletedPageIds: [...new Set([...removedIds, ...[...all.values()].filter(isGone).map(({ id }) => id)])] }
}

/** The sources and the views of databases that are gone. The hub names only the pages. */
export const listPartsOf = ({ sources, views }: DatabaseParts, pageIds: readonly string[]) => {
    if (pageIds.length === 0) return { sourceIds: [], viewIds: [] }
    const gone = new Set(pageIds)
    return {
        sourceIds: [...sources.values()].filter(({ databaseId }) => gone.has(databaseId)).map(({ id }) => id),
        viewIds: [...views.values()].filter(({ pageId }) => gone.has(pageId)).map(({ id }) => id),
    }
}
