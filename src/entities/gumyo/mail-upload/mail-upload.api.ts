import {
    deletedMailUploadApiSchema,
    type MailUploadCondition,
    mailUploadListApiSchema,
    type MailUploadListQuery,
    mailUploadSummaryApiSchema,
    ownMailUploadListApiSchema,
} from '@entities/gumyo/mail-upload/mail-upload.schema'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const ADMIN_UPLOADS_PATH = '/api/mail/admin/uploads'
const OWN_UPLOADS_PATH = '/api/mail/uploads'

/** Lists the files that every user uploaded to attach to a mail. */
export const listMailUploads = (query: MailUploadListQuery = {}, request = fetchHub) => request(ADMIN_UPLOADS_PATH, mailUploadListApiSchema, query)

/** Lists the files that the viewer uploaded to attach to a mail, newest first. */
export const listOwnMailUploads = ({ page }: Pick<MailUploadListQuery, 'page'> = {}, request = fetchHub) =>
    request(OWN_UPLOADS_PATH, ownMailUploadListApiSchema, { page })

/** Counts and sums up all files that match, not only one page of them. */
export const getMailUploadSummary = ({ q, olderThanDays }: MailUploadCondition = {}, request = fetchHub) =>
    request(`${ADMIN_UPLOADS_PATH}/summary`, mailUploadSummaryApiSchema, { q, olderThanDays })

export const deleteMailUpload = (uploadId: number) =>
    clientFetch(createHubUrl(`${ADMIN_UPLOADS_PATH}/${uploadId}`), deletedMailUploadApiSchema, { method: 'DELETE' })
