import { z } from 'zod'
import { countSchema, createApiDataSchema, createApiPageSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import type { SortOrder } from '@shared/gumyo/lib/list-query'

export const MAIL_UPLOAD_SORT_KEYS = ['createdAt', 'size'] as const

/** What the console shows of an attachment. The hub sends nothing of the mail that it was uploaded for. */
export const mailUploadSchema = z.object({
    id: entityIdSchema,
    userId: z.string(),
    userEmail: z.string(),
    filename: z.string(),
    sizeBytes: countSchema,
    createdAt: isoDateStringSchema,
})

export type MailUpload = z.infer<typeof mailUploadSchema>

export const mailUploadListApiSchema = createApiPageSchema(mailUploadSchema)
export const mailUploadSummaryApiSchema = createApiDataSchema(z.object({ count: countSchema, totalBytes: countSchema }))
export const deletedMailUploadApiSchema = createApiDataSchema(mailUploadSchema.pick({ id: true }))

export type MailUploadCondition = { q?: string; olderThanDays?: string }

export type MailUploadListQuery = MailUploadCondition & {
    sort?: (typeof MAIL_UPLOAD_SORT_KEYS)[number]
    order?: SortOrder
    page?: number
    limit?: number
}
