import { type InfiniteData, infiniteQueryOptions, queryOptions, skipToken } from '@tanstack/react-query'
import { z } from 'zod'
import { MAILBOX_QUERY_DEFAULTS, requestMailbox, requestMailboxPage } from '@entities/mailbox/mailbox-request'
import { emailAddressSchema, type MailboxMessage, mailboxMessageDetailSchema, mailboxMessageSchema } from '@entities/mailbox/mailbox.schema'
import type { MailboxMessageListParams, MailboxSearchParams, MailboxSenderDomainParams } from '@entities/mailbox/mailbox.type'
import type { Paginated, Pagination } from '@shared/api/api-envelope'
import type { HubQuery } from '@shared/api/hub-url'
import { QUERY_KEY } from '@shared/query/query-key'

const FIRST_PAGE = 1
const SEARCH_PAGE_LIMIT = 20
const DOMAIN_PAGE_LIMIT = 100
const DOMAIN_MAX_PAGES = 2
const DOMAIN_STALE_TIME_MS = 60_000
const SENDERS_STALE_TIME_MS = 5 * 60_000

const requestMessagePage = async (path: string, query: HubQuery) => requestMailboxPage(path, mailboxMessageSchema, query)

const hasNextPage = ({ page, totalPages }: Pagination) => page < totalPages

const dedupeMessagePages = (data: InfiniteData<Paginated<MailboxMessage>, number>) => {
    const seenIds = new Set<number>()
    return {
        ...data,
        pages: data.pages.map((page) => ({
            ...page,
            data: page.data.filter(({ id }) => {
                if (seenIds.has(id)) return false
                seenIds.add(id)
                return true
            }),
        })),
    }
}

const MESSAGE_PAGE_OPTIONS = {
    ...MAILBOX_QUERY_DEFAULTS,
    initialPageParam: FIRST_PAGE,
    getNextPageParam: ({ pagination }: Paginated<MailboxMessage>) => (hasNextPage(pagination) ? pagination.page + 1 : undefined),
    select: dedupeMessagePages,
}

/** Reads the messages of an account or a folder page by page. It waits until one of them is given. */
export const mailboxMessagesQueryOptions = (params: MailboxMessageListParams) =>
    infiniteQueryOptions({
        ...MESSAGE_PAGE_OPTIONS,
        queryKey: QUERY_KEY.MAILBOX.MESSAGES.LIST(params),
        queryFn: params.accountId || params.folderId ? ({ pageParam }) => requestMessagePage('/messages', { ...params, page: pageParam }) : skipToken,
    })

const hasSearchCriteria = ({ q, fromAddress, toAddress, hasAttachment, isRead, isStarred, dateFrom, dateTo }: MailboxSearchParams) =>
    [q?.trim(), fromAddress, toAddress, dateFrom, dateTo].some(Boolean) || [hasAttachment, isRead, isStarred].some((value) => value !== undefined)

/** Searches messages page by page. It waits until something other than the account and the folder is given. The hub leaves out trash and spam unless `excludeJunk` is `false`. */
export const mailboxSearchQueryOptions = (params: MailboxSearchParams) =>
    infiniteQueryOptions({
        ...MESSAGE_PAGE_OPTIONS,
        queryKey: QUERY_KEY.MAILBOX.MESSAGES.SEARCH(params),
        queryFn: hasSearchCriteria(params)
            ? ({ pageParam }) =>
                  requestMessagePage('/messages/search', {
                      ...params,
                      q: params.q?.trim(),
                      limit: params.limit ?? SEARCH_PAGE_LIMIT,
                      page: pageParam,
                  })
            : skipToken,
    })

/** Opens a message, which marks it as read on the hub. */
export const mailboxMessageQueryOptions = (messageId: number | undefined) =>
    queryOptions({
        ...MAILBOX_QUERY_DEFAULTS,
        queryKey: QUERY_KEY.MAILBOX.MESSAGES.DETAIL(messageId),
        queryFn: messageId ? () => requestMailbox(`/messages/${messageId}`, mailboxMessageDetailSchema) : skipToken,
    })

/** Reads a message for the AI chat and leaves it unread. */
export const mailboxMessageBodyQueryOptions = (messageId: number | undefined) =>
    queryOptions({
        ...MAILBOX_QUERY_DEFAULTS,
        queryKey: QUERY_KEY.MAILBOX.MESSAGES.BODY(messageId),
        queryFn: messageId ? () => requestMailbox(`/messages/${messageId}`, mailboxMessageDetailSchema, { query: { markRead: false } }) : skipToken,
    })

export const mailboxThreadQueryOptions = (accountId: number | undefined, threadId: string | null | undefined) =>
    queryOptions({
        ...MAILBOX_QUERY_DEFAULTS,
        queryKey: QUERY_KEY.MAILBOX.MESSAGES.THREAD(accountId, threadId),
        queryFn:
            accountId && threadId
                ? () => requestMailbox('/messages/thread', z.array(mailboxMessageSchema), { query: { accountId, threadId } })
                : skipToken,
    })

export const mailboxSendersQueryOptions = () =>
    queryOptions({
        ...MAILBOX_QUERY_DEFAULTS,
        queryKey: QUERY_KEY.MAILBOX.MESSAGES.SENDERS,
        queryFn: () => requestMailbox('/messages/senders', z.array(emailAddressSchema)),
        staleTime: SENDERS_STALE_TIME_MS,
    })

const collectDomainMessages = async (
    { accountId, folderId, domain, limit }: MailboxSenderDomainParams & { domain: string },
    page = FIRST_PAGE,
): Promise<MailboxMessage[]> => {
    const { data, pagination } = await requestMessagePage('/messages', { accountId, folderId, page, limit: DOMAIN_PAGE_LIMIT })
    const matches = data.filter(({ fromAddress }) => fromAddress?.address.toLowerCase().endsWith(`@${domain}`))
    if (matches.length >= limit || page >= DOMAIN_MAX_PAGES || !hasNextPage(pagination)) return matches
    return [...matches, ...(await collectDomainMessages({ accountId, folderId, domain, limit: limit - matches.length }, page + 1))]
}

/**
 * Collects the latest messages that came from one domain. It looks through two pages of 100 at most and stops after the page that reaches `limit`, so the answer can be longer than `limit`.
 * @param params - `domain` is in lower case and has no `@`
 */
export const mailboxSenderDomainQueryOptions = ({ domain, ...params }: MailboxSenderDomainParams) =>
    queryOptions({
        ...MAILBOX_QUERY_DEFAULTS,
        queryKey: QUERY_KEY.MAILBOX.MESSAGES.SENDER_DOMAIN({ ...params, domain }),
        queryFn: domain && (params.accountId || params.folderId) ? () => collectDomainMessages({ ...params, domain }) : skipToken,
        staleTime: DOMAIN_STALE_TIME_MS,
    })
