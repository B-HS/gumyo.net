import { z } from 'zod'
import { createApiDataSchema, createApiPageSchema, entityIdSchema } from '@shared/api/api-envelope'
import { decodeHtmlEntities } from '@shared/lib/decode-html-entities'
import { VENDOR_ORDER } from '@shared/trender/constants/vendor'

const reportListItemSchema = z.object({
    id: entityIdSchema,
    kind: z.enum(['daily', 'weekly']),
    vendor: z.enum(VENDOR_ORDER).nullable(),
    title: z.string().transform(decodeHtmlEntities),
    periodStart: z.iso.date(),
    periodEnd: z.iso.date(),
})

export type ReportListItem = z.infer<typeof reportListItemSchema>

const reportDetailSchema = reportListItemSchema.extend({
    markdown: z.string(),
    citations: z.array(z.object({ number: z.number().int(), articleId: entityIdSchema })),
})

export type ReportDetail = z.infer<typeof reportDetailSchema>

export const reportListApiSchema = createApiPageSchema(reportListItemSchema)

export const reportDetailApiSchema = createApiDataSchema(reportDetailSchema)
