import { z } from 'zod'
import { MAIL_UPLOAD_SORT_KEYS } from '@entities/gumyo/mail-upload/mail-upload.schema'
import { createEnumParam, pageParam, SORT_ORDERS } from '@shared/gumyo/lib/list-query'

export const MAIL_UPLOAD_LIST_PATH = '/admin/mail/uploads'

/** Longest search word that the hub accepts. */
export const MAIL_UPLOAD_SEARCH_MAX_LENGTH = 255

export const MAIL_UPLOAD_OLD_DAYS = '30'

/** Conditions in the address of the uploaded attachments. */
export const mailUploadListSchema = z.object({
    q: z.string().trim().min(1).max(MAIL_UPLOAD_SEARCH_MAX_LENGTH).optional().catch(undefined),
    olderThanDays: createEnumParam([MAIL_UPLOAD_OLD_DAYS]),
    sort: createEnumParam(MAIL_UPLOAD_SORT_KEYS),
    order: createEnumParam(SORT_ORDERS),
    page: pageParam,
})
