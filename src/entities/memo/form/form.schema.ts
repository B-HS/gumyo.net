import { z } from 'zod'
import { FORM_AUDIENCES, OPTION_COLORS, questionShapeSchema } from '@entities/memo/database/database.schema'

/** What somebody can answer who knows nothing of the database. */
export const ASKED_TYPES = [
    'title',
    'text',
    'number',
    'select',
    'multi_select',
    'status',
    'date',
    'checkbox',
    'url',
    'email',
    'phone',
    'place',
] as const

const openQuestionSchema = questionShapeSchema.extend({
    propertyId: z.string(),
    type: z.enum(ASKED_TYPES),
    text: z.string(),
    description: z.string().default(''),
    options: z
        .array(z.object({ id: z.string(), name: z.string(), color: z.enum(OPTION_COLORS).nullable().catch(null) }))
        .readonly()
        .default([]),
})

/** Questions of a kind that the app does not know are left out. */
const openQuestionsSchema = z
    .array(openQuestionSchema.nullable().catch(null))
    .transform((questions): readonly OpenQuestion[] => questions.filter((question) => question !== null))

/** A form as somebody sees it who is about to answer. */
export const openFormSchema = z.object({
    id: z.string(),
    title: z.string(),
    description: z.string(),
    submitLabel: z.string(),
    audience: z.enum(FORM_AUDIENCES).catch('anyone'),
    isAnonymous: z.boolean(),
    questions: openQuestionsSchema,
})

export const thanksSchema = z.object({
    title: z.string(),
    text: z.string(),
    /** Where the answer is, for those who may see it. */
    pageId: z.string().nullable(),
})

export type AskedType = (typeof ASKED_TYPES)[number]
export type OpenQuestion = z.output<typeof openQuestionSchema>
export type OpenForm = z.output<typeof openFormSchema>
export type Thanks = z.output<typeof thanksSchema>
