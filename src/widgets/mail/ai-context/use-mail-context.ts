'use client'

import { useInfiniteQuery, useQueries, useQuery, type UseQueryResult } from '@tanstack/react-query'
import {
    mailboxMessageBodyQueryOptions,
    mailboxMessageQueryOptions,
    mailboxMessagesQueryOptions,
    mailboxSenderDomainQueryOptions,
    mailboxThreadQueryOptions,
} from '@entities/mailbox/mailbox-message.query'
import type { MailboxMessageDetail } from '@entities/mailbox/mailbox.schema'
import { extractEmailDomain } from '@shared/mail/lib/email'
import { deriveMailContextState } from '@widgets/mail/ai-context/mail-context'

const FOLDER_CONTEXT_LIMIT = 20
const DOMAIN_CONTEXT_LIMIT = 20

type UseMailContextArgs = {
    open: boolean
    accountId: number | undefined
    folderId: number | undefined
    folderName: string | null
    messageId: number | undefined
}

const combineDetailResults = (results: UseQueryResult<MailboxMessageDetail>[]) => ({
    contextMessages: results.flatMap(({ data }) => data ?? []),
    isDetailsLoading: results.some(({ isLoading }) => isLoading),
})

export const useMailContext = ({ open, accountId, folderId, folderName, messageId }: UseMailContextArgs) => {
    const detailQuery = useQuery(mailboxMessageQueryOptions(open ? messageId : undefined))
    const selectedDetail = detailQuery.data
    const contextAccountId = selectedDetail?.accountId ?? accountId
    const threadId = selectedDetail?.threadId

    const threadQuery = useQuery(mailboxThreadQueryOptions(contextAccountId, threadId))
    const threadMessages = threadQuery.data ?? []
    const isThread = !!threadId && threadMessages.length >= 2
    const isThreadResolved = !threadId || threadQuery.isSuccess || threadQuery.isError

    const domain = extractEmailDomain(selectedDetail?.fromAddress?.address)
    const domainQuery = useQuery(
        mailboxSenderDomainQueryOptions({
            accountId: contextAccountId,
            folderId: selectedDetail?.folderId,
            domain: isThreadResolved && !isThread ? (domain ?? undefined) : undefined,
            limit: DOMAIN_CONTEXT_LIMIT,
        }),
    )
    const domainMessages = domainQuery.data ?? []
    const domainContextIds = messageId
        ? [messageId, ...domainMessages.map(({ id }) => id).filter((id) => id !== messageId)].slice(0, DOMAIN_CONTEXT_LIMIT)
        : []

    const isFolderRead = open && !messageId && !!accountId && !!folderId
    const folderQuery = useInfiniteQuery(mailboxMessagesQueryOptions(isFolderRead ? { accountId, folderId, limit: FOLDER_CONTEXT_LIMIT } : {}))
    const folderMessages = folderQuery.data?.pages[0]?.data ?? []

    const getContextIds = () => {
        if (isThread) return threadMessages.map(({ id }) => id)
        if (messageId && domain) return domainContextIds
        if (!messageId && folderId) return folderMessages.map(({ id }) => id)
        return []
    }

    const { contextMessages, isDetailsLoading } = useQueries({
        queries: getContextIds().map((id) => ({ ...mailboxMessageBodyQueryOptions(id), enabled: open })),
        combine: combineDetailResults,
    })

    const state = deriveMailContextState({
        hasMessageSelected: !!messageId,
        isThread,
        threadCount: threadMessages.length,
        domain,
        domainCount: domainContextIds.length,
        folderName,
        folderCount: folderMessages.length,
    })

    const isSourceLoading = [detailQuery, threadQuery, domainQuery, folderQuery].some(({ isLoading }) => isLoading)
    const isCollecting = open && (isSourceLoading || isDetailsLoading)
    const hasContext = contextMessages.length > 0

    return { state, contextMessages, isCollecting, hasContext }
}
