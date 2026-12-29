import { APP_PATH } from '@shared/memo/constants/site'

/** `names` are the tags that a memo must have, or one of them with `isAny`. Without any name every memo with a tag is in the list. */
export type MemoTagsView = { type: 'tags'; names: readonly string[]; excluded: readonly string[]; isAny: boolean }

export type MemoListView = { type: 'all' } | { type: 'trash' } | { type: 'folder'; folderId: string } | MemoTagsView

/** `page` carries the list that it was opened from, or `null` when the address does not say. */
export type MemoRoute = { type: 'home' } | { type: 'list'; view: MemoListView } | { type: 'page'; pageId: string; view: MemoListView | null }

const VIEW_PARAM = 'in'
const ALL_SEGMENT = 'all'
const TRASH_SEGMENT = 'trash'
const TAGS_SEGMENT = 'tags'
const TAG_PARAM = 'tag'
const EXCLUDED_PARAM = 'not'
const ANY_PARAM = 'any'
const FOLDER_SEGMENT = 'f'
const PAGE_SEGMENT = 'p'
const ID_PATTERN = /^[\w-]{1,64}$/

type MemoSearch = Pick<URLSearchParams, 'get' | 'getAll'>

const parseTagsView = (search: MemoSearch): MemoTagsView => ({
    type: TAGS_SEGMENT,
    names: search.getAll(TAG_PARAM),
    excluded: search.getAll(EXCLUDED_PARAM),
    isAny: search.get(ANY_PARAM) !== null,
})

const parseView = (search: MemoSearch): MemoListView | null => {
    const value = search.get(VIEW_PARAM)
    if (value === null || !ID_PATTERN.test(value)) return null
    if (value === ALL_SEGMENT || value === TRASH_SEGMENT) return { type: value }
    return value === TAGS_SEGMENT ? parseTagsView(search) : { type: 'folder', folderId: value }
}

const listTagEntries = ({ names, excluded, isAny }: MemoTagsView) => [
    ...names.map((name) => [TAG_PARAM, name]),
    ...excluded.map((name) => [EXCLUDED_PARAM, name]),
    ...(isAny ? [[ANY_PARAM, '1']] : []),
]

const createQuery = (entries: string[][]) => (entries.length === 0 ? '' : `?${new URLSearchParams(entries).toString()}`)

/** Reads an address below `/app`, or returns `null` for one that the app does not have. */
export const parseMemoRoute = (pathname: string, search: MemoSearch): MemoRoute | null => {
    if (pathname === APP_PATH) return { type: 'home' }
    if (!pathname.startsWith(`${APP_PATH}/`)) return null

    const [segment, id, ...rest] = pathname.slice(APP_PATH.length + 1).split('/')
    if (rest.length > 0) return null
    if (id === undefined && segment === TAGS_SEGMENT) return { type: 'list', view: parseTagsView(search) }
    if (id === undefined) return segment === ALL_SEGMENT || segment === TRASH_SEGMENT ? { type: 'list', view: { type: segment } } : null
    if (!ID_PATTERN.test(id)) return null
    if (segment === FOLDER_SEGMENT) return { type: 'list', view: { type: 'folder', folderId: id } }
    return segment === PAGE_SEGMENT ? { type: 'page', pageId: id, view: parseView(search) } : null
}

export const createListHref = (view: MemoListView) => {
    if (view.type === 'folder') return `${APP_PATH}/${FOLDER_SEGMENT}/${view.folderId}`
    return `${APP_PATH}/${view.type}${view.type === 'tags' ? createQuery(listTagEntries(view)) : ''}`
}

/** The hub looks for the path of this address in the text to find which pages link to which, so it must stay `/app/p/<id>`. */
export const createPageHref = (pageId: string, view: MemoListView) => {
    const name = view.type === 'folder' ? view.folderId : view.type
    return `${APP_PATH}/${PAGE_SEGMENT}/${pageId}${createQuery([[VIEW_PARAM, name], ...(view.type === 'tags' ? listTagEntries(view) : [])])}`
}

/** The list of the memos with one tag. */
export const createTagView = (name: string): MemoTagsView => ({ type: 'tags', names: [name], excluded: [], isAny: false })

export const isSameView = (left: MemoListView, right: MemoListView) => createListHref(left) === createListHref(right)
