import { z } from 'zod'
import { memoRowFilterSchema } from '@entities/memo/database/database.schema'
import { memoValueSchema } from '@entities/memo/database/value.schema'
import { repeatSchema } from '@entities/memo/reminder/reminder.schema'
import { isoDateStringSchema } from '@shared/api/api-envelope'

export const TAKEN = ['today', 'now', 'actor', 'row'] as const
export const ROW_EVENTS = ['added', 'edited'] as const
export const INSERT_PLACES = ['above', 'below', 'start', 'end'] as const

/** What a property gets: something that is only known then, what a formula comes to, or always the same. `null` empties it. */
const givenSchema = z.union([z.strictObject({ take: z.enum(TAKEN) }), z.strictObject({ formula: z.string() }), memoValueSchema]).nullable()

const givenValuesSchema = z.record(z.string(), givenSchema)

const buttonTriggerSchema = z.object({ type: z.literal('button') })
const rowsTriggerSchema = z.object({
    type: z.literal('rows'),
    on: z.array(z.enum(ROW_EVENTS)).readonly(),
    /** Only changes of these count. Without any, all of them do. */
    propertyIds: z.array(z.string()).readonly().default([]),
    filter: memoRowFilterSchema.nullish(),
})
const timeTriggerSchema = z.object({ type: z.literal('time'), startsAt: isoDateStringSchema, timeZone: z.string(), repeat: repeatSchema })

const addresseeSchema = z.union([
    z.enum(['owner', 'actor']),
    z.strictObject({ user: z.string() }),
    /** Everybody whom the row has in this property. */
    z.strictObject({ property: z.string() }),
])

const actionSchema = z.discriminatedUnion('type', [
    z.object({ type: z.literal('set_values'), title: z.string().nullish(), values: givenValuesSchema.default({}) }),
    z.object({ type: z.literal('add_row'), sourceId: z.string(), title: z.string().default(''), values: givenValuesSchema.default({}) }),
    z.object({ type: z.literal('add_page'), parentId: z.string().nullish(), title: z.string().default(''), markdown: z.string().default('') }),
    z.object({ type: z.literal('edit_rows'), sourceId: z.string(), filter: memoRowFilterSchema, values: givenValuesSchema }),
    z.object({ type: z.literal('archive') }),
    z.object({ type: z.literal('notify'), to: z.array(addresseeSchema).readonly(), text: z.string() }),
    z.object({ type: z.literal('webhook'), webhookId: z.string() }),
    /** The device does these when somebody presses a button. */
    z.object({ type: z.literal('confirm'), text: z.string() }),
    z.object({ type: z.literal('open'), address: z.string() }),
    z.object({ type: z.literal('insert'), markdown: z.string(), place: z.enum(INSERT_PLACES) }),
])

export const automationSchema = z.object({
    id: z.string(),
    /** The memo that a button is in, or the database. */
    pageId: z.string(),
    sourceId: z.string().nullable(),
    /** Only rows that this view shows count. */
    viewId: z.string().nullable(),
    name: z.string(),
    trigger: z.discriminatedUnion('type', [buttonTriggerSchema, rowsTriggerSchema, timeTriggerSchema]),
    actions: z.array(actionSchema).readonly(),
    isActive: z.boolean(),
    /** Why it has stopped by itself. */
    failure: z.object({ error: z.looseObject({ code: z.string().optional().catch(undefined) }).catch({}) }).nullable(),
    nextAt: isoDateStringSchema.nullable(),
    lastRunAt: isoDateStringSchema.nullable(),
})

/** One that the app cannot read is left out, because saving it would lose what the app does not know. */
export const automationsSchema = z
    .array(automationSchema.nullable().catch(null))
    .transform((automations): readonly Automation[] => automations.filter((automation) => automation !== null))

export type Automation = z.output<typeof automationSchema>
export type AutomationTrigger = Automation['trigger']
export type RowsTrigger = z.output<typeof rowsTriggerSchema>
export type TimeTrigger = z.output<typeof timeTriggerSchema>
export type AutomationAction = z.output<typeof actionSchema>
export type ActionType = AutomationAction['type']
export type ActionOf<Type extends ActionType> = Extract<AutomationAction, { type: Type }>
export type Addressee = z.output<typeof addresseeSchema>
export type GivenValue = z.output<typeof givenSchema>
export type GivenValues = z.output<typeof givenValuesSchema>
export type Taken = (typeof TAKEN)[number]
export type InsertPlace = (typeof INSERT_PLACES)[number]

/** A button of a memo has a page, and everything else a source. */
export type AutomationDraft = {
    pageId: string | null
    sourceId: string | null
    viewId: string | null
    name: string
    trigger: AutomationTrigger
    actions: readonly AutomationAction[]
}
export type AutomationChanges = Partial<Pick<Automation, 'name' | 'trigger' | 'actions' | 'isActive'>>
