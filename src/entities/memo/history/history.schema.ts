import { z } from 'zod'
import { countSchema, isoDateStringSchema } from '@shared/api/api-envelope'

/** What the app has words for. The hub may tell of more, which the list leaves out. */
export const ACTIVITY_KINDS = [
    'created',
    'edited',
    'renamed',
    'moved',
    'trashed',
    'restored',
    'archived',
    'unarchived',
    'version_restored',
    'published',
    'unpublished',
] as const

const activitySchema = z.object({
    type: z.literal('activity'),
    kind: z.string(),
    source: z.string(),
    tokenName: z.string().nullable(),
    userName: z.string().nullable(),
    details: z.unknown(),
    startedAt: isoDateStringSchema,
    endedAt: isoDateStringSchema,
})

export const memoVersionSchema = z.object({
    id: z.string(),
    /** `auto` was left when somebody stopped writing, `manual` by the user, and `restore` before another version took its place. */
    reason: z.enum(['auto', 'manual', 'restore']).catch('auto'),
    name: z.string().nullable(),
    title: z.string(),
    revision: countSchema,
    userName: z.string().nullable(),
    createdAt: isoDateStringSchema,
})

export const historyEntrySchema = z.discriminatedUnion('type', [activitySchema, memoVersionSchema.extend({ type: z.literal('version') })])

export type MemoActivity = z.infer<typeof activitySchema>
export type MemoActivityKind = (typeof ACTIVITY_KINDS)[number]
export type MemoVersion = z.infer<typeof memoVersionSchema>
export type MemoHistoryEntry = z.infer<typeof historyEntrySchema>
