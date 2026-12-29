import type { MemoPage } from '@entities/memo/page/page.schema'
import { createDatabaseHref, createListHref, createPageHref, type MemoListView } from '@shared/memo/lib/memo-route'

/** Where a page opens. Folders open as a list, and a row without a list beside it, because its place is in its database. */
export const getPageHref = ({ id, kind, sourceId }: MemoPage, view: MemoListView = { type: 'all' }) => {
    if (kind === 'database') return createDatabaseHref(id)
    if (kind !== 'page') return createListHref({ type: 'folder', folderId: id })
    return sourceId === null || view.type === 'trash' || view.type === 'archive' ? createPageHref(id, view) : createDatabaseHref(id)
}
