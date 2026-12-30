import { z } from 'zod'
import { memoShareSchema } from '@entities/memo/access/access.schema'
import { memoValuesSchema } from '@entities/memo/database/value.schema'
import { memoFilterSchema } from '@entities/memo/filter/filter.schema'
import { MEMO_SORT_FIELDS } from '@entities/memo/settings/settings.schema'
import { memoEncryptionSchema } from '@entities/memo/vault/vault.schema'
import { countSchema, isoDateStringSchema } from '@shared/api/api-envelope'

const PAGE_KINDS = ['page', 'folder', 'smart_folder', 'database'] as const

/** `replies` are conversations that the user is in, and `mentions` only those in which they are called. */
export const PAGE_NOTIFIES = ['all', 'replies', 'mentions', 'none'] as const

const sortSchema = z.object({ field: z.enum(MEMO_SORT_FIELDS), direction: z.enum(['asc', 'desc']).default('asc') })

/** A change replaces all of it, so what the app does not know is kept. */
const styleSchema = z.looseObject({ sort: sortSchema.optional().catch(undefined), groupsByDate: z.boolean().optional().catch(undefined) })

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
    cover: coverSchema.nullable().catch(null).default(null),
    /** Only of folders and smart folders so far: how their list is sorted. */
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
export type MemoCover = z.infer<typeof coverSchema>
export type MemoPageStyle = z.infer<typeof styleSchema>
export type MemoPage = z.infer<typeof memoPageSchema>
