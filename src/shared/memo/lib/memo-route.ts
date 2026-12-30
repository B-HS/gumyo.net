import { isDateOnly } from '@shared/lib/date-only'
import { SETTINGS_SECTIONS, type SettingsSection } from '@shared/memo/constants/settings-section'
import {
    APP_PATH,
    ASK_PATH,
    HOME_PATH,
    INBOX_PATH,
    INVITE_PATH,
    LIBRARY_PATH,
    QUICK_NOTE_PATH,
    SETTINGS_PATH,
    WEBHOOKS_PATH,
} from '@shared/memo/constants/site'

/** `names` are the tags that a memo must have, or one of them with `isAny`. Without any name every memo with a tag is in the list. */
export type MemoTagsView = { type: 'tags'; names: readonly string[]; excluded: readonly string[]; isAny: boolean }

/** Every file of the memos, or those of one kind. */
export type MemoFilesView = { type: 'files'; kind: string | null }

/** A list of memos. */
export type MemoPagesView =
    | { type: 'all' }
    | { type: 'archive' }
    | { type: 'publications' }
    /** What the user has let others into, and what others have let the user into. */
    | { type: 'shared' }
    | { type: 'trash' }
    /** Memos that others are made of. */
    | { type: 'templates' }
    | { type: 'folder'; folderId: string }
    | MemoTagsView

/** What is still to do in the databases whose rows are tasks. */
export type MemoTasksView = { type: 'tasks' }

/** One time that an event happens. */
export type MemoEventPlace = { uid: string; date: string }

/** The events of the calendar and the dates of the memos. Without a day it is today. */
export type MemoCalendarView = { type: 'calendar'; day: string | null; event: MemoEventPlace | null }

export type MemoListView = MemoPagesView | MemoFilesView | MemoTasksView | MemoCalendarView

export const LIBRARY_KINDS = ['all', 'page', 'folder', 'database'] as const
export const LIBRARY_SORTS = ['editedAt', 'createdAt', 'title', 'folder'] as const

/** Everything that the user has, as a table. `words` is what its names have to have. */
export type MemoLibrary = {
    kind: (typeof LIBRARY_KINDS)[number]
    sort: (typeof LIBRARY_SORTS)[number]
    isReversed: boolean
    words: string
}

/** A memo over or beside what the address opens. */
export type MemoPeek = { pageId: string; place: 'side' | 'middle' }

/**
 * `home` is the address without anything, which is the list of folders on a phone and all memos elsewhere. `start` is the screen that begins a day.
 * `page` carries the list that it was opened from, or `null` when the address does not say.
 * `webhookId` is the webhook that is open in the settings.
 * `viewId` and `rowId` say which view of a database is shown and which of its rows is open beside it.
 * `history` is `null` for the memo itself, the id of a version of it, `HISTORY_NOW`, or empty for the list of what was done.
 */
export type MemoRoute =
    | { type: 'home' }
    | { type: 'start' }
    | { type: 'library'; library: MemoLibrary }
    | { type: 'settings'; section: SettingsSection | null; webhookId: string | null }
    | { type: 'asks'; askId: string | null }
    | { type: 'list'; view: MemoListView }
    | { type: 'page'; pageId: string; view: MemoListView | null; history: string | null; viewId: string | null; rowId: string | null }

const VIEW_PARAM = 'in'
const HISTORY_PARAM = 'history'
const ALL_SEGMENT = 'all'
const ARCHIVE_SEGMENT = 'archive'
const PUBLICATIONS_SEGMENT = 'publications'
const SHARED_SEGMENT = 'shared'
const TRASH_SEGMENT = 'trash'
const TEMPLATES_SEGMENT = 'templates'
const PLAIN_SEGMENTS = [ALL_SEGMENT, ARCHIVE_SEGMENT, PUBLICATIONS_SEGMENT, SHARED_SEGMENT, TRASH_SEGMENT, TEMPLATES_SEGMENT] as const
const TAGS_SEGMENT = 'tags'
const FILES_SEGMENT = 'files'
const TASKS_SEGMENT = 'tasks'
/** What the user was told had a list of its own once, and old links still name it. */
const GONE_SEGMENT = 'inbox'
const CALENDAR_SEGMENT = 'calendar'
const DAY_PARAM = 'day'
const EVENT_PARAM = 'event'
const EVENT_DATE_PARAM = 'on'
const UID_MAX_LENGTH = 255
const KIND_PARAM = 'kind'
const FILE_PARAM = 'file'
const THREAD_PARAM = 'thread'
const TAG_PARAM = 'tag'
const EXCLUDED_PARAM = 'not'
const ANY_PARAM = 'any'
const SHOWN_PARAM = 'view'
const ROW_PARAM = 'row'
const SORT_PARAM = 'sort'
const REVERSED_PARAM = 'reversed'
const WORDS_PARAM = 'q'
const WORDS_MAX_LENGTH = 200
const PEEK_PARAMS = { side: 'beside', middle: 'over' } as const
const FOLDER_SEGMENT = 'f'
const PAGE_SEGMENT = 'p'
const ID_PATTERN = /^[\w-]{1,64}$/

/** The memo as it is now, in the list of what was done with it. */
export const HISTORY_NOW = 'now'

type MemoSearch = Pick<URLSearchParams, 'get' | 'getAll'>

const isPlainSegment = (value: string): value is (typeof PLAIN_SEGMENTS)[number] => PLAIN_SEGMENTS.some((segment) => segment === value)

const parseTagsView = (search: MemoSearch): MemoTagsView => ({
    type: TAGS_SEGMENT,
    names: search.getAll(TAG_PARAM),
    excluded: search.getAll(EXCLUDED_PARAM),
    isAny: search.get(ANY_PARAM) !== null,
})

const parseId = (value: string | null) => (value !== null && ID_PATTERN.test(value) ? value : null)

const parseFilesView = (search: MemoSearch): MemoFilesView => ({ type: FILES_SEGMENT, kind: parseId(search.get(KIND_PARAM)) })

const parseDay = (value: string | null) => (value !== null && isDateOnly(value) ? value : null)

const parseCalendarView = (search: MemoSearch): MemoCalendarView => {
    const uid = search.get(EVENT_PARAM)
    const date = parseDay(search.get(EVENT_DATE_PARAM))
    const isKnown = uid !== null && uid !== '' && uid.length <= UID_MAX_LENGTH && date !== null
    return { type: CALENDAR_SEGMENT, day: parseDay(search.get(DAY_PARAM)) ?? date, event: isKnown ? { uid, date } : null }
}

const parseView = (search: MemoSearch): MemoListView | null => {
    const value = search.get(VIEW_PARAM)
    if (value === null || value === GONE_SEGMENT || !ID_PATTERN.test(value)) return null
    if (isPlainSegment(value)) return { type: value }
    if (value === FILES_SEGMENT) return parseFilesView(search)
    if (value === TASKS_SEGMENT) return { type: value }
    if (value === CALENDAR_SEGMENT) return { ...parseCalendarView(search), event: null }
    return value === TAGS_SEGMENT ? parseTagsView(search) : { type: 'folder', folderId: value }
}

const parseLibrary = (search: MemoSearch): MemoLibrary => ({
    kind: LIBRARY_KINDS.find((kind) => kind === search.get(KIND_PARAM)) ?? 'all',
    sort: LIBRARY_SORTS.find((sort) => sort === search.get(SORT_PARAM)) ?? 'editedAt',
    isReversed: search.get(REVERSED_PARAM) !== null,
    words: (search.get(WORDS_PARAM) ?? '').slice(0, WORDS_MAX_LENGTH),
})

const parseHistory = (search: MemoSearch) => {
    const value = search.get(HISTORY_PARAM)
    return value === null || value === '' || ID_PATTERN.test(value) ? value : ''
}

const listTagEntries = ({ names, excluded, isAny }: MemoTagsView) => [
    ...names.map((name) => [TAG_PARAM, name]),
    ...excluded.map((name) => [EXCLUDED_PARAM, name]),
    ...(isAny ? [[ANY_PARAM, '1']] : []),
]

const listCalendarEntries = ({ day, event }: MemoCalendarView) => [
    ...(day === null ? [] : [[DAY_PARAM, day]]),
    ...(event === null
        ? []
        : [
              [EVENT_PARAM, event.uid],
              [EVENT_DATE_PARAM, event.date],
          ]),
]

const listViewEntries = (view: MemoListView) => {
    if (view.type === 'calendar') return listCalendarEntries(view)
    if (view.type === 'files') return view.kind === null ? [] : [[KIND_PARAM, view.kind]]
    return view.type === 'tags' ? listTagEntries(view) : []
}

const createQuery = (entries: string[][]) => (entries.length === 0 ? '' : `?${new URLSearchParams(entries).toString()}`)

/** Reads the id behind a path that has a list, or `undefined` for an address that is not below it. */
const parseIdBelow = (path: string, pathname: string) => {
    if (pathname === path) return null
    return pathname.startsWith(`${path}/`) ? (parseId(pathname.slice(path.length + 1)) ?? undefined) : undefined
}

/** Reads an address below `/app`, or returns `null` for one that the app does not have. */
export const parseMemoRoute = (pathname: string, search: MemoSearch): MemoRoute | null => {
    if (pathname === APP_PATH) return { type: 'home' }
    if (!pathname.startsWith(`${APP_PATH}/`)) return null

    if (pathname === QUICK_NOTE_PATH || pathname === INVITE_PATH || pathname === INBOX_PATH) return { type: 'home' }
    if (pathname === HOME_PATH) return { type: 'start' }
    if (pathname === LIBRARY_PATH) return { type: 'library', library: parseLibrary(search) }

    const webhookId = parseIdBelow(WEBHOOKS_PATH, pathname)
    if (webhookId !== undefined) return { type: 'settings', section: 'webhooks', webhookId }
    const sectionName = parseIdBelow(SETTINGS_PATH, pathname)
    if (sectionName === null) return { type: 'settings', section: null, webhookId: null }
    const section = SETTINGS_SECTIONS.find((name) => name === sectionName)
    if (section !== undefined) return { type: 'settings', section, webhookId: null }
    const askId = parseIdBelow(ASK_PATH, pathname)
    if (askId !== undefined) return { type: 'asks', askId }

    const [segment, id, ...rest] = pathname.slice(APP_PATH.length + 1).split('/')
    if (rest.length > 0) return null
    if (id === undefined && segment === TAGS_SEGMENT) return { type: 'list', view: parseTagsView(search) }
    if (id === undefined && segment === TASKS_SEGMENT) return { type: 'list', view: { type: segment } }
    if (id === undefined && segment === CALENDAR_SEGMENT) return { type: 'list', view: parseCalendarView(search) }
    if (id === undefined && segment === FILES_SEGMENT) return { type: 'list', view: parseFilesView(search) }
    if (id === undefined) return segment !== undefined && isPlainSegment(segment) ? { type: 'list', view: { type: segment } } : null
    if (!ID_PATTERN.test(id)) return null
    if (segment === FOLDER_SEGMENT) return { type: 'list', view: { type: 'folder', folderId: id } }
    if (segment !== PAGE_SEGMENT) return null
    return {
        type: 'page',
        pageId: id,
        view: parseView(search),
        history: parseHistory(search),
        viewId: parseId(search.get(SHOWN_PARAM)),
        rowId: parseId(search.get(ROW_PARAM)),
    }
}

export const createListHref = (view: MemoListView) => {
    if (view.type === 'folder') return `${APP_PATH}/${FOLDER_SEGMENT}/${view.folderId}`
    return `${APP_PATH}/${view.type}${createQuery(listViewEntries(view))}`
}

export const createLibraryHref = ({ kind, sort, isReversed, words }: MemoLibrary) =>
    `${LIBRARY_PATH}${createQuery([
        ...(kind === 'all' ? [] : [[KIND_PARAM, kind]]),
        ...(sort === 'editedAt' ? [] : [[SORT_PARAM, sort]]),
        ...(isReversed ? [[REVERSED_PARAM, '1']] : []),
        ...(words === '' ? [] : [[WORDS_PARAM, words]]),
    ])}`

export const readPeek = (search: MemoSearch): MemoPeek | null => {
    const besideId = parseId(search.get(PEEK_PARAMS.side))
    if (besideId !== null) return { pageId: besideId, place: 'side' }
    const overId = parseId(search.get(PEEK_PARAMS.middle))
    return overId === null ? null : { pageId: overId, place: 'middle' }
}

/** The same address with another memo over or beside it, or with none. The row of a database gives way to it. */
export const changePeek = (pathname: string, search: MemoSearch & { toString: () => string }, peek: MemoPeek | null) => {
    const params = new URLSearchParams(search.toString())
    Object.values(PEEK_PARAMS).forEach((name) => params.delete(name))
    if (peek !== null) {
        params.delete(ROW_PARAM)
        params.set(PEEK_PARAMS[peek.place], peek.pageId)
    }
    return `${pathname}${params.size === 0 ? '' : `?${params.toString()}`}`
}

/** An event with the days around it. */
export const createEventHref = (uid: string, date: string) => createListHref({ type: 'calendar', day: date, event: { uid, date } })

const listPlaceEntries = (view: MemoListView) => [
    [VIEW_PARAM, view.type === 'folder' ? view.folderId : view.type],
    ...listViewEntries(view.type === 'calendar' ? { ...view, event: null } : view),
]

/** Without a list the memo opens beside the folder that it is in. The hub looks for the path of this address in the text to find which pages link to which, so it must stay `/app/p/<id>`. */
export const createPageHref = (pageId: string, view: MemoListView | null, history: string | null = null) =>
    `${APP_PATH}/${PAGE_SEGMENT}/${pageId}${createQuery([
        ...(view === null ? [] : listPlaceEntries(view)),
        ...(history === null ? [] : [[HISTORY_PARAM, history]]),
    ])}`

/** A database with one of its views, and maybe with a row beside it. It is a page like the others, so links to it are found as well. */
export const createDatabaseHref = (databaseId: string, viewId: string | null = null, rowId: string | null = null) =>
    `${APP_PATH}/${PAGE_SEGMENT}/${databaseId}${createQuery([
        ...(viewId === null ? [] : [[SHOWN_PARAM, viewId]]),
        ...(rowId === null ? [] : [[ROW_PARAM, rowId]]),
    ])}`

/** Any id opens a conversation. One that the hub does not know is new. */
export const createAskHref = (askId: string) => `${ASK_PATH}/${askId}`

export const createSettingId = (name: string) => `setting-${name}`

/** A part of the settings, and maybe one setting in it. */
export const createSettingsHref = (section: SettingsSection, setting: string | null = null) =>
    `${SETTINGS_PATH}/${section}${setting === null ? '' : `#${createSettingId(setting)}`}`

export const createWebhookHref = (webhookId: string) => `${WEBHOOKS_PATH}/${webhookId}`

/** A memo at one of its files. */
export const createFileHref = (pageId: string, view: MemoListView, fileId: string) =>
    `${createPageHref(pageId, view)}&${new URLSearchParams({ [FILE_PARAM]: fileId }).toString()}`

/** A memo with one of the conversations about it. */
export const createThreadHref = (pageId: string, view: MemoListView | null, threadId: string) =>
    `${createPageHref(pageId, view)}${view === null ? '?' : '&'}${new URLSearchParams({ [THREAD_PARAM]: threadId }).toString()}`

export const getOpenedThreadId = (search: MemoSearch) => parseId(search.get(THREAD_PARAM))

/** A block of a memo. The hub reads the block from this very form of the address, so nothing else may stand in it. */
export const createBlockHref = (pageId: string, blockId: string | null) =>
    `${APP_PATH}/${PAGE_SEGMENT}/${pageId}${blockId === null ? '' : `#${blockId}`}`

/** The file that a memo was opened for. */
export const getOpenedFileId = (search: MemoSearch) => parseId(search.get(FILE_PARAM))

/** The list of the memos with one tag. */
export const createTagView = (name: string): MemoTagsView => ({ type: 'tags', names: [name], excluded: [], isAny: false })

export const isSameView = (left: MemoListView, right: MemoListView) => createListHref(left) === createListHref(right)
