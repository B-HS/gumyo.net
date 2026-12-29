import { z } from 'zod'
import { countSchema, isoDateStringSchema } from '@shared/api/api-envelope'

const PAGE_KINDS = ['page', 'folder', 'smart_folder'] as const

export const memoPageSchema = z.object({
    id: z.string(),
    kind: z.enum(PAGE_KINDS).catch('page'),
    systemName: z.string().nullable(),
    parentId: z.string().nullable(),
    position: z.string(),
    title: z.string(),
    favoritePosition: z.string().nullable(),
    isPinned: z.boolean(),
    isReadOnly: z.boolean(),
    archivedAt: isoDateStringSchema.nullable(),
    trashedAt: isoDateStringSchema.nullable(),
    /** From then on the trash hides it. The hub deletes nothing by itself. */
    expiresAt: isoDateStringSchema.nullable().default(null),
    trashRootId: z.string().nullable(),
    documentRevision: countSchema.nullable(),
    snippet: z.string().nullable(),
    /** The names of the tags in the text. */
    tags: z.array(z.string()).readonly().default([]),
    seq: countSchema,
    createdAt: isoDateStringSchema,
    updatedAt: isoDateStringSchema,
})

export type MemoPage = z.infer<typeof memoPageSchema>
