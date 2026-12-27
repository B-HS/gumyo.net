import { queryOptions, useQueryClient } from '@tanstack/react-query'
import { deleteMailUpload, getMailUploadSummary, listMailUploads, listOwnMailUploads } from '@entities/gumyo/mail-upload/mail-upload.api'
import type { MailUploadCondition, MailUploadListQuery } from '@entities/gumyo/mail-upload/mail-upload.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { getConsoleErrorMessage, isMissing } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'

const UPLOAD_KEYS = [CONSOLE_QUERY_KEY.MAIL_UPLOADS.ALL, CONSOLE_QUERY_KEY.MAIL_UPLOAD_SUMMARY.ALL]

export const mailUploadListQueryOptions = (query: MailUploadListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.MAIL_UPLOADS.LIST(query),
        queryFn: () => listMailUploads(query, request),
    })

export const ownMailUploadListQueryOptions = ({ page }: Pick<MailUploadListQuery, 'page'>, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.OWN_MAIL_UPLOADS.LIST({ page }),
        queryFn: () => listOwnMailUploads({ page }, request),
    })

export const mailUploadSummaryQueryOptions = ({ q, olderThanDays }: MailUploadCondition, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.MAIL_UPLOAD_SUMMARY.LIST({ q, olderThanDays }),
        queryFn: () => getMailUploadSummary({ q, olderThanDays }, request),
    })

/** Deletes an attachment of any user. The list is read again too when someone else deleted it first. */
export const useDeleteMailUpload = () => {
    const queryClient = useQueryClient()

    return useToastMutation({
        mutationFn: async (uploadId: number) => {
            try {
                return await deleteMailUpload(uploadId)
            } catch (error) {
                if (isMissing(error)) await Promise.all(UPLOAD_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
                throw error
            }
        },
        successMessage: '첨부를 삭제했습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '첨부를 삭제하지 못했습니다.'),
        invalidate: UPLOAD_KEYS,
    })
}
