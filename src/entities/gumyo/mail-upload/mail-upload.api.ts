import {
    deletedMailUploadApiSchema,
    type MailUploadCondition,
    mailUploadListApiSchema,
    type MailUploadListQuery,
    mailUploadSummaryApiSchema,
} from '@entities/gumyo/mail-upload/mail-upload.schema'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const ADMIN_UPLOADS_PATH = '/api/mail/admin/uploads'

/** Lists the files that every user uploaded to attach to a mail. */
export const listMailUploads = (query: MailUploadListQuery = {}, request = fetchHub) => request(ADMIN_UPLOADS_PATH, mailUploadListApiSchema, query)

/** Counts and sums up all files that match, not only one page of them. */
export const getMailUploadSummary = ({ q, olderThanDays }: MailUploadCondition = {}, request = fetchHub) =>
    request(`${ADMIN_UPLOADS_PATH}/summary`, mailUploadSummaryApiSchema, { q, olderThanDays })

export const deleteMailUpload = (uploadId: number) =>
    clientFetch(createHubUrl(`${ADMIN_UPLOADS_PATH}/${uploadId}`), deletedMailUploadApiSchema, { method: 'DELETE' })
