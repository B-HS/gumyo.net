import { z } from 'zod'
import { memoShareSchema } from '@entities/memo/access/access.schema'
import { memoValuesSchema } from '@entities/memo/database/value.schema'
import { OPTION_COLORS } from '@entities/memo/database/database.schema'
import { memoFilterSchema } from '@entities/memo/filter/filter.schema'
import { MEMO_SORT_FIELDS } from '@entities/memo/settings/settings.schema'
import { memoEncryptionSchema } from '@entities/memo/vault/vault.schema'
import { countSchema, isoDateStringSchema } from '@shared/api/api-envelope'

const PAGE_KINDS = ['page', 'folder', 'smart_folder', 'database'] as const

/** `replies` are conversations that the user is in, and `mentions` only those in which they are called. */
export const PAGE_NOTIFIES = ['all', 'replies', 'mentions', 'none'] as const

const sortSchema = z.object({ field: z.enum(MEMO_SORT_FIELDS), direction: z.enum(['asc', 'desc']).default('asc') })

export const PAGE_FONTS = ['default', 'serif', 'mono'] as const

/** What is behind the text, as on the paper of a notebook. */
export const PAGE_PAPERS = ['none', 'lines', 'wideLines', 'grid', 'wideGrid'] as const

/** A change replaces all of it, so what the app does not know is kept. */
const styleSchema = z.looseObject({
    font: z.enum(PAGE_FONTS).optional().catch(undefined),
    isSmall: z.boolean().optional().catch(undefined),
    /** The text takes the whole width of its column. */
    isWide: z.boolean().optional().catch(undefined),
    paper: z.enum(PAGE_PAPERS).optional().catch(undefined),
    sort: sortSchema.optional().catch(undefined),
    groupsByDate: z.boolean().optional().catch(undefined),
    /** Whether the memos in a folder show as cards. */
    isGallery: z.boolean().optional().catch(undefined),
})

const PICTURE_ADDRESS = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/

/** Stands before the name of a page. The app has a picture for the names of symbols that it knows. */
const iconSchema = z.discriminatedUnion('type', [
    z.object({ type: z.literal('emoji'), value: z.string() }),
    z.object({ type: z.literal('symbol'), name: z.string(), color: z.enum(OPTION_COLORS).optional().catch(undefined) }),
    /** The whole picture is in the address, so nobody has to ask another server for it. */
    z.object({ type: z.literal('picture'), data: z.string().regex(PICTURE_ADDRESS) }),
])

/** The picture above a page. `offset` is the part of a high one that shows, from its top at 0 to its bottom at 1. */
const coverSchema = z.discriminatedUnion('type', [
    z.object({ type: z.literal('color'), color: z.string() }),
    z.object({ type: z.literal('file'), fileId: z.string(), offset: z.number().default(0) }),
    z.object({ type: z.literal('url'), url: z.string(), offset: z.number().default(0) }),
])

/** What the hub has counted in the text. */
const digestSchema = z.object({
    taskCount: countSchema.default(0),
    doneCount: countSchema.default(0),
    fileCount: countSchema.default(0),
    /** The first picture. */
    imageId: z.string().nullable().default(null),
})

/** Somebody has looked whether what a memo says is still right. `until` is missing where that has no end. */
const verificationSchema = z.object({
    until: z.string().nullable().default(null),
    by: z.string().nullable().default(null),
    at: isoDateStringSchema.nullable().default(null),
})

export const memoPageSchema = z.object({
    id: z.string(),
    kind: z.enum(PAGE_KINDS).catch('page'),
    systemName: z.string().nullable(),
    parentId: z.string().nullable(),
    /** The source of a database whose row it is. */
    sourceId: z.string().nullable().default(null),
    /** Counts the rows of the source. The hub gives it, so a new row waits for it. */
    itemNumber: z.number().nullable().default(null),
    /** Rows are made of it. It is no row itself. */
    isTemplate: z.boolean().default(false),
    /** What a row has in the properties of its source. */
    values: memoValuesSchema.default({}),
    position: z.string(),
    title: z.string(),
    icon: iconSchema.nullable().catch(null).default(null),
    cover: coverSchema.nullable().catch(null).default(null),
    /** How the text of a memo looks, or the list of a folder. */
    style: styleSchema.nullable().default(null),
    /** What a smart folder shows. */
    filter: memoFilterSchema.nullable().default(null),
    favoritePosition: z.string().nullable(),
    isPinned: z.boolean(),
    isReadOnly: z.boolean(),
    archivedAt: isoDateStringSchema.nullable(),
    trashedAt: isoDateStringSchema.nullable(),
    /** From then on the trash hides it. The hub deletes nothing by itself. */
    expiresAt: isoDateStringSchema.nullable().default(null),
    trashRootId: z.string().nullable(),
    /** The memo has an address of its own that others can open. */
    isPublished: z.boolean().default(false),
    /** The user has let others into the page itself. */
    isShared: z.boolean().default(false),
    /** Missing for the pages of the user. */
    share: memoShareSchema.nullable().default(null),
    /** Missing for a memo that is not locked. Of a locked one the hub knows no text. */
    encryption: memoEncryptionSchema.nullable().default(null),
    documentRevision: countSchema.nullable(),
    snippet: z.string().nullable(),
    /** `null` for a text without any of these, and for a locked one. */
    digest: digestSchema.nullable().catch(null).default(null),
    /** The names of the tags in the text. */
    tags: z.array(z.string()).readonly().default([]),
    /** Who has made it, and who has last changed it. Missing when the account is gone. */
    createdBy: z.string().nullable().default(null),
    updatedBy: z.string().nullable().default(null),
    /** Who takes care of it. */
    ownerId: z.string().nullable().default(null),
    verification: verificationSchema.nullable().catch(null).default(null),
    /** When the user last had it open, on any device. */
    visitedAt: isoDateStringSchema.nullable().catch(null).default(null),
    /** `null` for what is usual: everything for the owner, and the own conversations for others. */
    notify: z.enum(PAGE_NOTIFIES).nullable().catch(null).default(null),
    seq: countSchema,
    createdAt: isoDateStringSchema,
    updatedAt: isoDateStringSchema,
})

export type MemoSort = z.infer<typeof sortSchema>
export type PageNotify = (typeof PAGE_NOTIFIES)[number]
export type MemoIcon = z.infer<typeof iconSchema>
export type PageFont = (typeof PAGE_FONTS)[number]
export type PagePaper = (typeof PAGE_PAPERS)[number]
export type MemoCover = z.infer<typeof coverSchema>
export type MemoPageStyle = z.infer<typeof styleSchema>
export type MemoPage = z.infer<typeof memoPageSchema>
