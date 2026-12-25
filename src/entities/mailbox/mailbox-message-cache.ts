import type { InfiniteData, QueryClient, QueryKey } from '@tanstack/react-query'
import type { MailboxFolder, MailboxMessage, MailboxMessageDetail } from '@entities/mailbox/mailbox.schema'
import type { MailboxMessageListParams, MarkAllMessagesReadParams, MoveMessagesParams } from '@entities/mailbox/mailbox.type'
import { QUERY_KEY } from '@shared/query/query-key'

type MessagePages = InfiniteData<{ data: MailboxMessage[] }>
type MessageFlags = Partial<Pick<MailboxMessage, 'isRead' | 'isStarred'>>
type MessageFlagFilter = Pick<MailboxMessageListParams, 'isRead' | 'isStarred'>
type CachedMessageState = Pick<MailboxMessage, 'id' | 'folderId' | 'isRead'>
type UpdateMessages = (messages: MailboxMessage[]) => MailboxMessage[]

const { FOLDERS, MESSAGES } = QUERY_KEY.MAILBOX
const LIST_KEYS = [MESSAGES.LISTS, MESSAGES.SEARCHES]

const createFilteredListKeys = (filter: MessageFlagFilter) => [MESSAGES.LIST(filter), MESSAGES.SEARCH(filter)]

const updateLists = (queryClient: QueryClient, queryKeys: readonly QueryKey[], update: UpdateMessages) =>
    queryKeys.forEach((queryKey) =>
        queryClient.setQueriesData<MessagePages>({ queryKey }, (cached) =>
            cached === undefined ? undefined : { ...cached, pages: cached.pages.map((page) => ({ ...page, data: update(page.data) })) },
        ),
    )

const updateThreadsWith = (queryClient: QueryClient, messageIds: ReadonlySet<number>, update: UpdateMessages) =>
    queryClient.getQueriesData<MailboxMessage[]>({ queryKey: MESSAGES.THREADS }).forEach(([queryKey, messages]) => {
        if (!messages?.some(({ id }) => messageIds.has(id))) return
        queryClient.setQueryData(queryKey, update(messages))
    })

const createRemoval =
    (messageIds: ReadonlySet<number>): UpdateMessages =>
    (messages) =>
        messages.filter(({ id }) => !messageIds.has(id))

const patchMessages = (queryClient: QueryClient, messageIds: readonly number[], flags: MessageFlags) => {
    const idSet = new Set(messageIds)
    const patch: UpdateMessages = (messages) => messages.map((message) => (idSet.has(message.id) ? { ...message, ...flags } : message))

    updateLists(queryClient, LIST_KEYS, patch)
    updateThreadsWith(queryClient, idSet, patch)
    idSet.forEach((messageId) =>
        queryClient.setQueryData<MailboxMessageDetail>(MESSAGES.DETAIL(messageId), (detail) =>
            detail === undefined ? undefined : { ...detail, ...flags },
        ),
    )
}

const collectCachedMessages = (queryClient: QueryClient) => {
    const listed = LIST_KEYS.flatMap((queryKey) => queryClient.getQueriesData<MessagePages>({ queryKey })).flatMap(
        ([, cached]) => cached?.pages.flatMap((page) => page.data) ?? [],
    )
    const threaded = queryClient.getQueriesData<MailboxMessage[]>({ queryKey: MESSAGES.THREADS }).flatMap(([, messages]) => messages ?? [])
    const opened = queryClient.getQueriesData<MailboxMessageDetail>({ queryKey: MESSAGES.DETAILS }).flatMap(([, detail]) => detail ?? [])

    return [...listed, ...threaded, ...opened].reduce(
        (messages, message) => (messages.has(message.id) ? messages : messages.set(message.id, message)),
        new Map<number, CachedMessageState>(),
    )
}

const countByFolder = (queryClient: QueryClient, messageIds: readonly number[], isRead: boolean) => {
    const cachedMessages = collectCachedMessages(queryClient)

    return [...new Set(messageIds)].reduce((counts, messageId) => {
        const message = cachedMessages.get(messageId)
        return message?.isRead === isRead ? counts.set(message.folderId, (counts.get(message.folderId) ?? 0) + 1) : counts
    }, new Map<number, number>())
}

const updateFolders = (queryClient: QueryClient, update: (folder: MailboxFolder) => MailboxFolder) =>
    queryClient.setQueriesData<MailboxFolder[]>({ queryKey: FOLDERS.ALL }, (folders) => folders?.map(update))

const changeUnreadCounts = (queryClient: QueryClient, counts: ReadonlyMap<number, number>, direction: 1 | -1) =>
    updateFolders(queryClient, (folder) => {
        const count = counts.get(folder.id)
        return count === undefined ? folder : { ...folder, unreadCount: Math.max(0, folder.unreadCount + direction * count) }
    })

export const applyReadChange = (queryClient: QueryClient, messageIds: readonly number[], isRead: boolean) => {
    const changedCounts = countByFolder(queryClient, messageIds, !isRead)
    patchMessages(queryClient, messageIds, { isRead })
    changeUnreadCounts(queryClient, changedCounts, isRead ? -1 : 1)
}

export const applyStarChange = (queryClient: QueryClient, messageIds: readonly number[], isStarred: boolean) => {
    if (!isStarred) updateLists(queryClient, createFilteredListKeys({ isStarred: true }), createRemoval(new Set(messageIds)))
    patchMessages(queryClient, messageIds, { isStarred })
}

export const applyAllRead = (queryClient: QueryClient, { accountId, folderId }: MarkAllMessagesReadParams) => {
    updateFolders(queryClient, (folder) =>
        (folderId === undefined ? folder.accountId === accountId : folder.id === folderId) ? { ...folder, unreadCount: 0 } : folder,
    )
    updateLists(queryClient, LIST_KEYS, (messages) =>
        messages.map((message) =>
            (folderId === undefined ? message.accountId === accountId : message.folderId === folderId) ? { ...message, isRead: true } : message,
        ),
    )
}

export const applyMove = (queryClient: QueryClient, { messageIds, targetFolderId }: MoveMessagesParams) => {
    const unreadCounts = countByFolder(queryClient, messageIds, false)
    const movedUnreadCount = [...unreadCounts.values()].reduce((total, count) => total + count, 0)
    updateLists(queryClient, LIST_KEYS, createRemoval(new Set(messageIds)))
    changeUnreadCounts(queryClient, unreadCounts, -1)
    changeUnreadCounts(queryClient, new Map([[targetFolderId, movedUnreadCount]]), 1)
}

export const applyDeletion = (queryClient: QueryClient, messageIds: readonly number[]) => {
    const unreadCounts = countByFolder(queryClient, messageIds, false)
    const idSet = new Set(messageIds)
    const remove = createRemoval(idSet)
    updateLists(queryClient, LIST_KEYS, remove)
    updateThreadsWith(queryClient, idSet, remove)
    changeUnreadCounts(queryClient, unreadCounts, -1)
}

export const removeMessageDetails = (queryClient: QueryClient, messageIds: readonly number[]) =>
    messageIds.forEach((messageId) => queryClient.removeQueries({ queryKey: MESSAGES.DETAIL(messageId), exact: true }))

const isFetchingAny = (queryClient: QueryClient, queryKeys: readonly QueryKey[]) =>
    queryKeys.some((queryKey) => queryClient.isFetching({ queryKey }) > 0)

/**
 * Stops the running list queries and returns a function that puts the mailbox data back as it is now.
 * Details and threads keep loading, because nothing would start them again. A query that was removed in the meantime stays removed.
 * @param hasFolderCancel - also stop the folder queries
 */
export const snapshotMailbox = async (queryClient: QueryClient, hasFolderCancel: boolean) => {
    const cancelledKeys = hasFolderCancel ? [...LIST_KEYS, FOLDERS.ALL] : LIST_KEYS
    const wasListFetching = isFetchingAny(queryClient, LIST_KEYS)
    const wasFolderFetching = hasFolderCancel && isFetchingAny(queryClient, [FOLDERS.ALL])
    await Promise.all(cancelledKeys.map((queryKey) => queryClient.cancelQueries({ queryKey })))

    const queryCache = queryClient.getQueryCache()
    const snapshots = [MESSAGES.ALL, FOLDERS.ALL].flatMap((queryKey) =>
        queryCache.findAll({ queryKey }).map((query) => ({ query, data: query.state.data })),
    )
    const restore = () =>
        snapshots
            .filter(({ query }) => queryCache.get(query.queryHash) === query)
            .forEach(({ query, data }) => queryClient.setQueryData(query.queryKey, data))

    return { restore, wasListFetching, wasFolderFetching }
}

const refetch = (queryClient: QueryClient, queryKeys: readonly QueryKey[]) =>
    queryKeys.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }))

/** Marks messages and folders as stale without reading them again, so an open message is not read twice. */
export const expireMailbox = (queryClient: QueryClient) =>
    [MESSAGES.ALL, FOLDERS.ALL].forEach((queryKey) => void queryClient.invalidateQueries({ queryKey, refetchType: 'none' }))

export const refetchMessageLists = (queryClient: QueryClient) => refetch(queryClient, LIST_KEYS)

export const refetchFilteredLists = (queryClient: QueryClient, filter: MessageFlagFilter) => refetch(queryClient, createFilteredListKeys(filter))

export const refetchFolders = (queryClient: QueryClient) => refetch(queryClient, [FOLDERS.ALL])

export const refetchMailbox = (queryClient: QueryClient) => refetch(queryClient, [MESSAGES.ALL, FOLDERS.ALL])
