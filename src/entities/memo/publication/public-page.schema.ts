import { z } from 'zod'
import { PUBLIC_THEMES } from '@entities/memo/publication/publication.schema'
import { isoDateStringSchema } from '@shared/api/api-envelope'

/** A piece of a text, as the editor stores it. */
export type PublicNode = {
    type: string
    text?: string
    attrs?: Record<string, unknown>
    marks?: { type: string; attrs?: Record<string, unknown> }[]
    content?: PublicNode[]
}

const attributesSchema = z.record(z.string(), z.unknown())

const nodeSchema: z.ZodType<PublicNode> = z.object({
    type: z.string(),
    text: z.string().optional(),
    attrs: attributesSchema.optional(),
    marks: z.array(z.object({ type: z.string(), attrs: attributesSchema.optional() })).optional(),
    get content() {
        return z.array(nodeSchema).optional()
    },
})

const linkSchema = z.object({ id: z.string(), title: z.string() })

export const publicPageSchema = z.object({
    site: z.object({
        slug: z.string(),
        rootId: z.string(),
        isIndexed: z.boolean(),
        allowsDuplicate: z.boolean(),
        theme: z.enum(PUBLIC_THEMES).catch('auto'),
        title: z.string(),
        description: z.string().nullable(),
        imageFileId: z.string().nullable(),
    }),
    id: z.string(),
    title: z.string(),
    updatedAt: isoDateStringSchema,
    content: z.array(nodeSchema),
    /** The memos above it, beginning with the published one. Empty when its owner does not show them. */
    path: z.array(linkSchema),
    children: z.array(linkSchema),
})

export const publicSitesSchema = z.array(z.object({ slug: z.string(), updatedAt: isoDateStringSchema }))

export type PublicPage = z.output<typeof publicPageSchema>
export type PublicPageLink = z.output<typeof linkSchema>
