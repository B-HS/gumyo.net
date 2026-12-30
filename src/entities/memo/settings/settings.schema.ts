import { z } from 'zod'

export const WEEK_STARTS = ['sunday', 'monday'] as const
export const SHORTCUT_SETS = ['notes', 'notion'] as const
export const MATH_RESULTS = ['suggest', 'insert', 'off'] as const
/** What the text of a new memo starts with. `title` is what the hub has before anybody chooses, and means the same as `body` here. */
export const FIRST_LINES = ['title', 'heading', 'subheading', 'body'] as const
export const START_PAGES = ['all', 'home', 'library', 'calendar', 'last'] as const
export const MEMO_SORT_FIELDS = ['editedAt', 'createdAt', 'title'] as const

/** What the user has chosen for all memos. `client` belongs to the apps, which share it. */
export const memoSettingsSchema = z.object({
    weekStartsOn: z.enum(WEEK_STARTS).catch('sunday'),
    defaultSort: z.enum(MEMO_SORT_FIELDS).catch('editedAt'),
    firstLine: z.enum(FIRST_LINES).catch('title'),
    /** Where days begin and end. */
    timeZone: z.string().catch('Asia/Seoul'),
    /** Whether a quick note goes below the last one. */
    continuesQuickNote: z.boolean().catch(false),
    /** Whether a checked item goes to the end of its list. */
    sortsCheckedItems: z.boolean().catch(false),
    /** Whether a word after `#` becomes a tag when a space follows. */
    detectsTags: z.boolean().catch(true),
    /** Whether the answer of a sum is shown behind it, written down at once, or neither. */
    mathResults: z.enum(MATH_RESULTS).catch('suggest'),
    /** Whether what is shown outside the app leaves out what a memo is called. */
    hidesTitles: z.boolean().catch(false),
    /** Whether nobody can call the user with an `@`. */
    mutesMentions: z.boolean().catch(false),
    /** Whether the events of the calendar show up here. `null` until the user has chosen. */
    showsCalendar: z.boolean().nullable().catch(null),
    /** The names of those that the user has chosen. */
    chosen: z.array(z.string()).readonly().catch([]),
    client: z
        .looseObject({
            groupsLists: z.boolean().optional().catch(undefined),
            /** Whether the lists that are no folder show cards. */
            showsGallery: z.boolean().optional().catch(undefined),
            /** Whether the headings of a memo stay beside its text. */
            showsContents: z.boolean().optional().catch(undefined),
            /** What the app had before `mathResults`. */
            showsResults: z.boolean().optional().catch(undefined),
            shortcuts: z.enum(SHORTCUT_SETS).optional().catch(undefined),
            /** Whether the menus copy the id of a page, for whoever writes programs with the API. */
            copiesIds: z.boolean().optional().catch(undefined),
            /** What the app shows when it opens. */
            startPage: z.enum(START_PAGES).optional().catch(undefined),
            /** The addresses of the views that the sidebar has. */
            pins: z.array(z.string()).readonly().optional().catch(undefined),
        })
        .catch({}),
})

export type MemoSettings = z.infer<typeof memoSettingsSchema>
export type MathResults = (typeof MATH_RESULTS)[number]
export type ShortcutSet = (typeof SHORTCUT_SETS)[number]
export type FirstLine = (typeof FIRST_LINES)[number]
export type StartPage = (typeof START_PAGES)[number]
export type WeekStart = (typeof WEEK_STARTS)[number]
export type MemoSortField = (typeof MEMO_SORT_FIELDS)[number]

/** Before the user has chosen anything, the hub sends no settings. */
export const DEFAULT_MEMO_SETTINGS: MemoSettings = {
    weekStartsOn: 'sunday',
    defaultSort: 'editedAt',
    firstLine: 'title',
    timeZone: 'Asia/Seoul',
    continuesQuickNote: false,
    sortsCheckedItems: false,
    detectsTags: true,
    mathResults: 'suggest',
    hidesTitles: false,
    mutesMentions: false,
    showsCalendar: null,
    chosen: [],
    client: {},
}

/** Somebody who had turned the answers off before there were three choices still has them off. */
export const readMathResults = ({ mathResults, chosen, client }: MemoSettings): MathResults =>
    client.showsResults === false && !chosen.includes('mathResults') ? 'off' : mathResults
