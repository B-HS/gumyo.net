import { z } from 'zod'
import { reminderSchema } from '@entities/memo/reminder/reminder.schema'

const ids = z.array(z.string()).readonly()

/** `from` and `to` are both days as `2027-02-03`, or both moments as `2027-02-03T04:00:00.000Z`. */
export const memoDateSchema = z.object({
    from: z.string(),
    to: z.string().nullable().default(null),
    timeZone: z.string().nullable().default(null),
    reminder: reminderSchema.nullish().catch(undefined),
})

/** `name` is what somebody calls it, and `address` is empty when nobody has written it. A place that was looked for keeps only its id, because Apple lets nobody store the rest. */
export const memoPlaceSchema = z.union([
    z.object({ name: z.string(), placeId: z.string().min(1) }),
    z.object({ name: z.string(), address: z.string().default(''), latitude: z.number(), longitude: z.number() }),
])

/** Somebody has looked at the row and says that it is right, until a day or for good. The hub knows who and when. */
export const memoVerificationSchema = z.object({
    until: z.string().nullable().default(null),
    by: z.string().nullable().default(null),
    at: z.string().nullable().default(null),
})

const madeSchema = z.union([
    z.object({ text: z.string() }),
    z.object({ number: z.number() }),
    z.object({ checkbox: z.boolean() }),
    z.object({ date: memoDateSchema }),
    z.object({ person: z.string() }),
    z.object({ page: z.string() }),
])

/** What a formula or a rollup comes to. */
export const memoMadeSchema = z.union([madeSchema, z.object({ list: z.array(madeSchema).readonly() })])

/** What a row has in one property. The name of its only key is the type of the property. */
export const memoValueSchema = z.union([
    z.object({ text: z.string() }),
    z.object({ url: z.string() }),
    z.object({ email: z.string() }),
    z.object({ phone: z.string() }),
    z.object({ number: z.number() }),
    z.object({ checkbox: z.boolean() }),
    z.object({ select: z.string() }),
    z.object({ status: z.string() }),
    z.object({ multi_select: ids }),
    z.object({ date: memoDateSchema }),
    z.object({ place: memoPlaceSchema }),
    z.object({ verification: memoVerificationSchema }),
    z.object({ person: ids }),
    z.object({ files: ids }),
    z.object({ relation: ids }),
    z.object({ rollup: memoMadeSchema }),
    z.object({ formula: memoMadeSchema }),
])

/** By the ids of the properties. What is empty is missing, and so is what the app cannot read. */
export const memoValuesSchema = z
    .record(z.string(), memoValueSchema.nullable().catch(null))
    .transform((values): MemoValues => Object.fromEntries(Object.entries(values).flatMap(([id, value]) => (value === null ? [] : [[id, value]]))))

export type MemoValue = z.output<typeof memoValueSchema>
export type MemoValues = Readonly<Record<string, MemoValue>>
/** `null` empties a property. */
export type MemoValueChanges = Readonly<Record<string, MemoValue | null>>
export type MemoDateValue = z.output<typeof memoDateSchema>
export type MemoPlace = z.output<typeof memoPlaceSchema>
export type MemoVerification = z.output<typeof memoVerificationSchema>
export type MemoMade = z.output<typeof memoMadeSchema>
