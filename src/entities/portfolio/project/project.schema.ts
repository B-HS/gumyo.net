import { z } from 'zod'

const MONTH_OR_YEAR = /^\d{4}(?:-(?:0[1-9]|1[0-2]))?$/
const SLUG = /^\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/

const textSchema = z.string().min(1)
const periodSchema = z.string().regex(MONTH_OR_YEAR)

const projectTextSchema = z.strictObject({
    title: textSchema,
    subtitle: textSchema,
    tagline: textSchema,
    why: textSchema,
    highlights: z.array(textSchema).min(1),
    roles: z.array(textSchema).min(1).optional(),
    pride: textSchema,
    notes: z.array(textSchema),
})

export const projectSchema = z.strictObject({
    slug: z.string().regex(SLUG),
    kind: z.enum(['product', 'toy']),
    order: z.int().positive(),
    category: textSchema,
    since: periodSchema.optional(),
    until: periodSchema.optional(),
    ongoing: z.boolean().optional(),
    status: z.enum(['active', 'paused', 'wip', 'archived']),
    stack: z.array(textSchema),
    links: z.array(
        z.strictObject({
            kind: z.enum(['live', 'source', 'npm', 'store', 'doc', 'other']),
            label: textSchema,
            href: z.url({ protocol: /^https$/ }),
        }),
    ),
    screenshots: z.array(z.strictObject({ file: textSchema, width: z.int().positive(), height: z.int().positive() })).min(1),
    i18n: z.strictObject({ ko: projectTextSchema, ja: projectTextSchema }),
})

export type Project = z.infer<typeof projectSchema>
