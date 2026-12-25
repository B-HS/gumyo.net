import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { mailboxMessageQueryOptions } from '@entities/mailbox/mailbox-message.query'
import { requestMailbox } from '@entities/mailbox/mailbox-request'
import { mailboxAcknowledgementSchema, mailboxDraftSchema } from '@entities/mailbox/mailbox.schema'
import type { CreateMailboxDraftParams, UpdateMailboxDraftParams } from '@entities/mailbox/mailbox.type'
import { QUERY_KEY } from '@shared/query/query-key'

const DRAFTS_PATH = '/drafts'
const DRAFT_MUTATION_META = { suppressErrorToast: true }
const DRAFT_RELATED_QUERY_KEYS = [QUERY_KEY.MAILBOX.MESSAGES.ALL, QUERY_KEY.MAILBOX.FOLDERS.ALL]

/** Reads a draft again each time it is opened. Wait for `isFetchedAfterMount` before editing, because the cached text can be older than the saved one. */
export const mailboxDraftQueryOptions = (draftId: number | undefined) => queryOptions({ ...mailboxMessageQueryOptions(draftId), staleTime: 0 })

const useRefreshDraftQueries = () => {
    const queryClient = useQueryClient()
    return () => DRAFT_RELATED_QUERY_KEYS.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }))
}

export const useCreateMailboxDraft = () => {
    const refreshDraftQueries = useRefreshDraftQueries()
    return useMutation({
        meta: DRAFT_MUTATION_META,
        mutationFn: (params: CreateMailboxDraftParams) => requestMailbox(DRAFTS_PATH, mailboxDraftSchema, { method: 'POST', body: params }),
        onSuccess: refreshDraftQueries,
    })
}

/** Saves a draft and puts the saved text into its cached detail. The lists only become stale, so saving while typing does not load them each time. */
export const useUpdateMailboxDraft = () => {
    const queryClient = useQueryClient()
    return useMutation({
        meta: DRAFT_MUTATION_META,
        mutationFn: ({ id, params }: { id: number; params: UpdateMailboxDraftParams }) =>
            requestMailbox(`${DRAFTS_PATH}/${id}`, mailboxDraftSchema, { method: 'PUT', body: params }),
        onSuccess: ({ accountId, folderId, subject, snippet, fromAddress, toAddresses, ccAddresses, bccAddresses, bodyHtml, bodyText }, { id }) => {
            queryClient.setQueryData(
                mailboxMessageQueryOptions(id).queryKey,
                (cached) =>
                    cached && {
                        ...cached,
                        accountId,
                        folderId,
                        subject,
                        snippet,
                        fromAddress,
                        toAddresses,
                        ccAddresses,
                        bccAddresses,
                        bodyHtml,
                        bodyText,
                    },
            )
            DRAFT_RELATED_QUERY_KEYS.forEach((queryKey) => queryClient.invalidateQueries({ queryKey, refetchType: 'none' }))
        },
    })
}

export const useDeleteMailboxDraft = () => {
    const refreshDraftQueries = useRefreshDraftQueries()
    return useMutation({
        meta: DRAFT_MUTATION_META,
        mutationFn: (id: number) => requestMailbox(`${DRAFTS_PATH}/${id}`, mailboxAcknowledgementSchema, { method: 'DELETE' }),
        onSuccess: refreshDraftQueries,
    })
}
