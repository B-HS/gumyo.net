import { z } from 'zod'
import { createApiDataSchema, entityIdSchema } from '@shared/api/api-envelope'

const markedIdsSchema = z.array(entityIdSchema)

const marksSchema = z.object({
    viewedArticleIds: markedIdsSchema,
    bookmarkedArticleIds: markedIdsSchema,
    bookmarkedReportIds: markedIdsSchema,
})

export type Marks = z.infer<typeof marksSchema>

export const marksApiSchema = createApiDataSchema(marksSchema)

export const bookmarkApiSchema = createApiDataSchema(z.object({ bookmarked: z.boolean() }))

export const articleViewApiSchema = createApiDataSchema(z.object({ viewed: z.literal(true) }))
