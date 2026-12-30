import { z } from 'zod'
import { memoSourceSchema, memoViewSchema } from '@entities/memo/database/database.schema'
import { memoValuesSchema } from '@entities/memo/database/value.schema'
import { memoPageSchema } from '@entities/memo/page/page.schema'
import { isoDateStringSchema } from '@shared/api/api-envelope'

/** A view of a published database. The hub keeps its conditions to itself and answers with the rows that fit. */
export const publicViewSchema = memoViewSchema.pick({ id: true, sourceId: true, blockId: true, name: true, type: true, config: true })

/** A source with the properties that some view shows. */
export const publicSourceSchema = memoSourceSchema.pick({ id: true, title: true, properties: true })

/** A row as visitors see it. People are in it by their names, and what no property shows is missing. */
export const publicRowSchema = z.object({
    id: z.string(),
    title: z.string(),
    icon: memoPageSchema.shape.icon,
    cover: memoPageSchema.shape.cover,
    itemNumber: z.number().nullish(),
    createdAt: isoDateStringSchema.nullish(),
    createdBy: z.string().nullish(),
    updatedAt: isoDateStringSchema.nullish(),
    updatedBy: z.string().nullish(),
    values: memoValuesSchema.default({}),
    /** What the published pages are called that the values lead to. */
    related: z.record(z.string(), z.string()).default({}),
})

const cursorSchema = z.union([z.string(), z.number()]).nullish()

const groupKeySchema = z.union([z.string(), z.number(), z.boolean(), z.null()])

const rowGroupSchema = z.object({
    key: groupKeySchema,
    items: z.array(publicRowSchema).default([]),
    nextCursor: cursorSchema,
    get groups() {
        return z.array(rowGroupSchema).nullish()
    },
})

export const publicRowsSchema = z.object({
    items: z.array(publicRowSchema).default([]),
    nextCursor: cursorSchema,
    groups: z.array(rowGroupSchema).nullish(),
})

export type PublicView = z.output<typeof publicViewSchema>
export type PublicSource = z.output<typeof publicSourceSchema>
export type PublicRow = z.output<typeof publicRowSchema>
export type PublicRows = z.output<typeof publicRowsSchema>
export type PublicRowGroup = z.output<typeof rowGroupSchema>
export type PublicGroupKey = z.output<typeof groupKeySchema>
