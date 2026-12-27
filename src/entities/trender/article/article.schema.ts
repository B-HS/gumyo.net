import { z } from 'zod'
import { countSchema, createApiDataSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import { decodeHtmlEntities } from '@shared/lib/decode-html-entities'
import { LANG_OPTIONS } from '@shared/trender/constants/article-filter'
import { VENDOR_ORDER } from '@shared/trender/constants/vendor'

const vendorSchema = z.enum(VENDOR_ORDER)

const articleListItemSchema = z.object({
    id: entityIdSchema,
    title: z.string().transform(decodeHtmlEntities),
    /** Missing in an answer that was stored before the hub told it. */
    lang: z.enum(LANG_OPTIONS.map(({ value }) => value)).optional(),
    sourceValue: z.string(),
    vendor: vendorSchema.nullable(),
    publishedAt: isoDateStringSchema.nullable(),
})

export type ArticleListItem = z.infer<typeof articleListItemSchema>

const articleDetailSchema = articleListItemSchema
    .omit({ sourceValue: true })
    .extend({ content: z.string().nullable(), url: z.string(), keywords: z.array(z.string()) })

export const articlePageApiSchema = createApiDataSchema(z.object({ articles: z.array(articleListItemSchema), nextCursor: z.string().nullable() }))

export type ArticlePage = z.infer<typeof articlePageApiSchema>

export const articleDetailApiSchema = createApiDataSchema(articleDetailSchema)

export const articleSourceListApiSchema = createApiDataSchema(z.array(z.object({ id: entityIdSchema, value: z.string() })))

export const articleSummaryApiSchema = createApiDataSchema(
    z.object({
        days: z.number().int().positive(),
        lastFetchedAt: isoDateStringSchema.nullable(),
        vendorCounts: z.array(z.object({ vendor: vendorSchema, count: countSchema })),
    }),
)

export type ArticleSummary = z.infer<typeof articleSummaryApiSchema>
