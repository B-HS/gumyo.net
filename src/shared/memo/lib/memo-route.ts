import { mergeSearch } from '@shared/lib/search-params'
import { APP_PATH } from '@shared/memo/constants/site'

export type MemoListView = { type: 'all' } | { type: 'trash' } | { type: 'folder'; folderId: string }

/** `page` carries the list that it was opened from, or `null` when the address does not say. */
export type MemoRoute = { type: 'home' } | { type: 'list'; view: MemoListView } | { type: 'page'; pageId: string; view: MemoListView | null }

const VIEW_PARAM = 'in'
const ALL_SEGMENT = 'all'
const TRASH_SEGMENT = 'trash'
const FOLDER_SEGMENT = 'f'
const PAGE_SEGMENT = 'p'
const ID_PATTERN = /^[\w-]{1,64}$/

const parseView = (value: string | null): MemoListView | null => {
    if (value === null || !ID_PATTERN.test(value)) return null
    if (value === ALL_SEGMENT || value === TRASH_SEGMENT) return { type: value }
    return { type: 'folder', folderId: value }
}

/** Reads an address below `/app`, or returns `null` for one that the app does not have. */
export const parseMemoRoute = (pathname: string, search: Pick<URLSearchParams, 'get'>): MemoRoute | null => {
    if (pathname === APP_PATH) return { type: 'home' }
    if (!pathname.startsWith(`${APP_PATH}/`)) return null

    const [segment, id, ...rest] = pathname.slice(APP_PATH.length + 1).split('/')
    if (rest.length > 0) return null
    if (id === undefined) return segment === ALL_SEGMENT || segment === TRASH_SEGMENT ? { type: 'list', view: { type: segment } } : null
    if (!ID_PATTERN.test(id)) return null
    if (segment === FOLDER_SEGMENT) return { type: 'list', view: { type: 'folder', folderId: id } }
    return segment === PAGE_SEGMENT ? { type: 'page', pageId: id, view: parseView(search.get(VIEW_PARAM)) } : null
}

export const createListHref = (view: MemoListView) =>
    view.type === 'folder' ? `${APP_PATH}/${FOLDER_SEGMENT}/${view.folderId}` : `${APP_PATH}/${view.type}`

/** The hub looks for the path of this address in the text to find which pages link to which, so it must stay `/app/p/<id>`. */
export const createPageHref = (pageId: string, view: MemoListView) =>
    `${APP_PATH}/${PAGE_SEGMENT}/${pageId}${mergeSearch('', { [VIEW_PARAM]: view.type === 'folder' ? view.folderId : view.type })}`

export const isSameView = (left: MemoListView, right: MemoListView) => createListHref(left) === createListHref(right)
