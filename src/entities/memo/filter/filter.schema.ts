import { z } from 'zod'

const DATE_UNITS = ['day', 'week', 'month'] as const

/** The kinds of files that the hub tells apart. */
const ATTACHMENT_KINDS = ['image', 'video', 'audio', 'pdf', 'scan', 'drawing', 'file'] as const

const names = z.array(z.string()).readonly()

/** A period that has today in it. */
const dateSpanSchema = z.union([z.object({ last: z.number(), unit: z.enum(DATE_UNITS) }), z.object({ this: z.enum(DATE_UNITS) })])
const dateFieldSchema = z.enum(['editedAt', 'createdAt'])

/** The conditions that the app can show and change. The hub knows more of them. */
const memoConditionSchema = z.union([
    z.object({ field: z.literal('tag'), operator: z.enum(['any_of', 'all_of', 'none_of']), value: names }),
    z.object({ field: z.literal('attachment'), operator: z.literal('any_of'), value: z.array(z.enum(ATTACHMENT_KINDS)).readonly() }),
    z.object({ field: z.literal('attachment'), operator: z.literal('not_empty') }),
    z.object({ field: dateFieldSchema, operator: z.literal('within'), value: dateSpanSchema }),
    z.object({ field: dateFieldSchema, operator: z.literal('is'), value: z.iso.date() }),
    z.object({ field: z.literal('checklist'), operator: z.literal('is'), value: z.enum(['any', 'unchecked', 'checked']) }),
    z.object({ field: z.enum(['pinned', 'favorite']), operator: z.literal('is'), value: z.boolean() }),
    z.object({ field: z.literal('text'), operator: z.literal('contains'), value: z.string() }),
])

/** Conditions stay as they came, so that one from another program is not lost when the others change. */
export const memoFilterSchema = z.object({ match: z.enum(['all', 'any']).default('all'), conditions: z.array(z.unknown()).readonly() })

export type MemoFilter = z.infer<typeof memoFilterSchema>
export type MemoCondition = z.infer<typeof memoConditionSchema>
export type MemoAttachmentKind = (typeof ATTACHMENT_KINDS)[number]
export type DateUnit = (typeof DATE_UNITS)[number]
export type DateSpan = z.infer<typeof dateSpanSchema>
export type DateField = z.infer<typeof dateFieldSchema>

/** Reads one condition, or returns `null` for one that the app does not know. */
export const readCondition = (condition: unknown): MemoCondition | null => memoConditionSchema.safeParse(condition).data ?? null

/** Reads a group of conditions inside of others. */
export const readGroup = (condition: unknown): MemoFilter | null => memoFilterSchema.safeParse(condition).data ?? null
