import { z } from 'zod'

export const REPEAT_FREQUENCIES = ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'] as const

/** How something repeats, as iCalendar says it. What the app does not know of a rule stays in it. */
export const repeatSchema = z.looseObject({
    freq: z.enum(REPEAT_FREQUENCIES),
    interval: z.number().optional(),
    byDay: z.array(z.string()).readonly().optional(),
})

const wholeSchema = z.object({
    /** How long before the date, as `PT15M` or `P1D`. */
    before: z.string().default('PT0M'),
    alert: z.enum(['notification', 'alarm']).default('notification'),
    repeat: repeatSchema.nullish().transform((repeat) => repeat ?? null),
})

/** Lets a date tell the user that it is there. A text alone says how long before. */
export const reminderSchema = z.union([z.string().transform((before) => wholeSchema.parse({ before })), wholeSchema])

export type MemoRepeat = z.output<typeof repeatSchema>
export type MemoReminder = z.output<typeof reminderSchema>
