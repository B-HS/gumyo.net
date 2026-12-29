import { findFolderOf, type MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoListView, MemoRoute } from '@shared/memo/lib/memo-route'

/** The list beside the memo that an address opens. An address that names no list gets the one that the memo is in. */
export const resolveView = (route: MemoRoute, pages: MemoPageMap): MemoListView => {
    if (route.type === 'list') return route.view
    if (route.type !== 'page') return { type: 'all' }
    if (route.view !== null) return route.view

    const page = pages.get(route.pageId)
    if (page === undefined) return { type: 'all' }
    if (page.trashedAt !== null) return { type: 'trash' }
    if (page.archivedAt !== null) return { type: 'archive' }

    const folder = findFolderOf(pages, page)
    if (folder === null && page.share !== null) return { type: 'shared' }
    return folder === null ? { type: 'all' } : { type: 'folder', folderId: folder.id }
}
