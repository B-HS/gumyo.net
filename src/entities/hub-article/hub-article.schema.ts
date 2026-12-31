import { z } from 'zod'
import { createApiDataSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import { decodeHtmlEntities } from '@shared/lib/decode-html-entities'

const title = z.string().transform(decodeHtmlEntities)

export const bookmarkedArticlePageApiSchema = createApiDataSchema(
    z.object({
        articles: z.array(z.object({ id: entityIdSchema, title, sourceValue: z.string(), publishedAt: isoDateStringSchema.nullable() })),
        nextCursor: z.string().nullable(),
    }),
)

/** The content is HTML or Markdown, as the site wrote it. */
export const articleBodyApiSchema = createApiDataSchema(z.object({ title, url: z.string(), content: z.string().nullable() }))
