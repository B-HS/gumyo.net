'use client'

import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, type ReactNode, useEffect, useRef, useState } from 'react'
import { Spinner } from '@sharpening/core/components/spinner'
import { mailboxAccountsQueryOptions } from '@entities/mailbox/mailbox-account.query'
import { mailboxFoldersQueryOptions } from '@entities/mailbox/mailbox-folder.query'
import {
    useDeleteMessages,
    useMarkMessagesRead,
    useMarkMessagesUnread,
    useStarMessages,
    useUnstarMessages,
} from '@entities/mailbox/mailbox-message.mutation'
import { mailboxMessagesQueryOptions } from '@entities/mailbox/mailbox-message.query'
import { useSyncMailbox } from '@entities/mailbox/mailbox-sync.query'
import type { MailboxFolder, MailboxMessage } from '@entities/mailbox/mailbox.schema'
import type { MailboxMessageListParams } from '@entities/mailbox/mailbox.type'
import { getMoveTargets } from '@features/mail/folder-label/folder-label'
import { useFolderName } from '@features/mail/folder-label/use-folder-name'
import { ListBar } from '@features/mail/list-bar/list-bar'
import { MailEmpty } from '@features/mail/mail-empty/mail-empty'
import { MessageRow } from '@features/mail/message-row/message-row'
import { MessageRowSkeleton } from '@features/mail/message-row/message-row-skeleton'
import { SelectionBar } from '@features/mail/selection-bar/selection-bar'
import { useIsCompact } from '@shared/mail/hooks/use-is-compact'
import { usePullToRefresh } from '@shared/mail/hooks/use-pull-to-refresh'
import { MailLoadError } from '@shared/mail/ui/mail-load-error'
import { useMoveMessagesWithUndo } from '@widgets/mail/message-actions/use-move-messages-with-undo'
import { MessageVirtualList } from '@widgets/mail/message-list/message-virtual-list'
import { useMessageSelection } from '@widgets/mail/message-list/use-message-selection'

const LOADING_SKELETON_COUNT = 20
const PULL_AT_TOP_TOUCH_CLASS = 'touch-pan-x touch-pan-down'

export type MessageListProps = {
    params: MailboxMessageListParams
    selectedMessageId?: number
    onSelectMessage: (message: MailboxMessage) => void
    onReply?: (message: MailboxMessage) => void
    onSelectedMessageDeleted?: () => void
    isPreparing?: boolean
    banner?: ReactNode
}

const hasSucceeded = async (request: Promise<unknown>) => {
    try {
        await request
        return true
    } catch {
        return false
    }
}

/** Messages of a folder or of the starred view, with their row actions and the selection. `isPreparing` keeps the skeleton while the page still looks for the folder. */
export const MessageList: FC<MessageListProps> = ({
    params,
    selectedMessageId,
    onSelectMessage,
    onReply,
    onSelectedMessageDeleted,
    isPreparing = false,
    banner,
}) => {
    const scrollRef = useRef<HTMLDivElement>(null)
    const openedRef = useRef<Pick<MessageListProps, 'selectedMessageId' | 'onSelectedMessageDeleted'>>({})

    const paramsKey = JSON.stringify(params)
    const [scrolledParamsKey, setScrolledParamsKey] = useState(paramsKey)
    const [isScrolledToTop, setIsScrolledToTop] = useState(true)
    const [pendingIds, setPendingIds] = useState<ReadonlySet<number>>(new Set())

    const t = useTranslations()
    const isCompact = useIsCompact()
    const { data, isLoading, isError, isRefetching, refetch, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } =
        useInfiniteQuery(mailboxMessagesQueryOptions(params))
    const { data: folders = [] } = useQuery(mailboxFoldersQueryOptions(params.accountId))
    const { data: accounts } = useQuery(mailboxAccountsQueryOptions())
    const starMessages = useStarMessages()
    const unstarMessages = useUnstarMessages()
    const markRead = useMarkMessagesRead()
    const markUnread = useMarkMessagesUnread()
    const { moveMessages, isMoving } = useMoveMessagesWithUndo()
    const getFolderName = useFolderName()
    const deleteMessages = useDeleteMessages()
    const syncMailbox = useSyncMailbox()

    const messages = data?.pages.flatMap((page) => page.data) ?? []
    const selection = useMessageSelection({ messageIds: messages.map(({ id }) => id), listKey: paramsKey })

    if (scrolledParamsKey !== paramsKey) {
        setScrolledParamsKey(paramsKey)
        setIsScrolledToTop(true)
    }

    const { accountId, folderId, isStarred } = params
    const hasSource = !!folderId || !!accountId
    const isListLoading = isLoading || (!hasSource && isPreparing)
    const namedFolders = folders.map((folder) => ({ ...folder, name: getFolderName(folder) }))
    const currentFolder = namedFolders.find(({ id }) => id === folderId)
    const archiveFolder = folders.find(({ type }) => type === 'archive')
    const moveTargets = getMoveTargets(namedFolders, folderId)
    const title = isStarred ? t('mail.starred') : currentFolder?.name
    const isBusy = isMoving || [starMessages, unstarMessages, markRead, markUnread, deleteMessages].some(({ isPending }) => isPending)

    const syncNow = async () => {
        if (accountId) await hasSucceeded(syncMailbox.mutateAsync({ accountId }))
    }

    const { pullDistance, isRefreshing, ...pullHandlers } = usePullToRefresh({ scrollRef, onRefresh: syncNow, enabled: isCompact })

    const runWithPendingRow = async (messageId: number, request: Promise<unknown>) => {
        setPendingIds((ids) => new Set(ids).add(messageId))
        const isDone = await hasSucceeded(request)
        setPendingIds((ids) => new Set([...ids].filter((id) => id !== messageId)))
        return isDone
    }

    const moveToFolder = (messageIds: number[], folder: MailboxFolder, sourceFolderId: number | undefined) =>
        moveMessages({ messageIds, targetFolderId: folder.id, notice: t('mail.movedToFolder', { folder: folder.name }), sourceFolderId })

    const closeIfDeleted = (messageIds: number[]) => {
        const opened = openedRef.current
        if (opened.selectedMessageId !== undefined && messageIds.includes(opened.selectedMessageId)) opened.onSelectedMessageDeleted?.()
    }

    const handleStar = ({ id, isStarred: isAlreadyStarred }: MailboxMessage) => (isAlreadyStarred ? unstarMessages : starMessages).mutate([id])

    const handleMarkReadToggle = ({ id, isRead }: MailboxMessage) => runWithPendingRow(id, (isRead ? markUnread : markRead).mutateAsync([id]))

    const handleArchive = async ({ id, folderId: sourceFolderId }: MailboxMessage) => {
        if (!archiveFolder) return
        await runWithPendingRow(id, moveMessages({ messageIds: [id], targetFolderId: archiveFolder.id, notice: t('mail.archived'), sourceFolderId }))
    }

    const handleDelete = async ({ id }: MailboxMessage) => {
        if (await runWithPendingRow(id, deleteMessages.mutateAsync([id]))) closeIfDeleted([id])
    }

    const runOnSelection = (run: (messageIds: number[]) => void) => {
        const messageIds = selection.selectedIds
        selection.clear()
        if (messageIds.length > 0) run(messageIds)
    }

    const handleDeleteSelected = () =>
        runOnSelection(async (messageIds) => {
            if (await hasSucceeded(deleteMessages.mutateAsync(messageIds))) closeIfDeleted(messageIds)
        })

    useEffect(() => {
        openedRef.current = { selectedMessageId, onSelectedMessageDeleted }
        return () => {
            openedRef.current = {}
        }
    }, [selectedMessageId, onSelectedMessageDeleted])

    const renderContent = () => {
        if (isListLoading) return <MessageRowSkeleton count={LOADING_SKELETON_COUNT} className='min-h-0 flex-1 overflow-hidden' />
        if (!hasSource && accounts?.length === 0) return <MailEmpty type='no-account' />
        if (isError && messages.length === 0) return <MailLoadError onRetry={() => refetch()} isRetrying={isRefetching} />
        if (messages.length === 0) {
            return <MailEmpty type='empty-folder' onSync={accountId ? syncNow : undefined} isSyncing={syncMailbox.isPending} />
        }
        return (
            <MessageVirtualList
                key={paramsKey}
                scrollRef={scrollRef}
                data-slot='message-list'
                className={isCompact && isScrolledToTop ? PULL_AT_TOP_TOUCH_CLASS : undefined}
                onScroll={(event) => setIsScrolledToTop(event.currentTarget.scrollTop <= 0)}
                {...pullHandlers}
                messages={messages}
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                isFetchNextPageError={isFetchNextPageError}
                onNextPage={fetchNextPage}
                header={
                    pullDistance > 0 || isRefreshing ? (
                        <div className='flex items-center justify-center overflow-hidden text-muted-foreground' style={{ height: pullDistance }}>
                            <Spinner label={t('common.loading')} className='size-4' />
                        </div>
                    ) : null
                }
                renderRow={(message, { isLastRow }) => (
                    <MessageRow
                        message={message}
                        isSelected={selectedMessageId === message.id}
                        onSelect={onSelectMessage}
                        onStar={handleStar}
                        isSelectionMode={selection.isSelectionMode}
                        isChecked={selection.isPicked(message.id)}
                        onToggleSelect={selection.toggle}
                        onLongPress={selection.startWith}
                        onReply={onReply ?? onSelectMessage}
                        onMarkReadToggle={handleMarkReadToggle}
                        onArchive={archiveFolder ? handleArchive : undefined}
                        onDelete={handleDelete}
                        onMove={({ id, folderId: sourceFolderId }, folder) => moveToFolder([id], folder, sourceFolderId)}
                        moveTargets={moveTargets}
                        isActionPending={pendingIds.has(message.id)}
                        hasContextMenu={!isCompact}
                        isSwipeable={isCompact}
                        isLastRow={isLastRow}
                    />
                )}
            />
        )
    }

    return (
        <section aria-label={title ?? t('mail.folders')} className='flex h-full min-h-0 flex-col bg-card'>
            {selection.isSelectionMode ? (
                <SelectionBar
                    selectedCount={selection.selectedIds.length}
                    totalCount={messages.length}
                    folders={namedFolders}
                    currentFolderId={folderId}
                    onClear={selection.clear}
                    onSelectAll={selection.selectAll}
                    onMarkRead={() => runOnSelection(markRead.mutate)}
                    onMarkUnread={() => runOnSelection(markUnread.mutate)}
                    onStar={() => runOnSelection(starMessages.mutate)}
                    onUnstar={() => runOnSelection(unstarMessages.mutate)}
                    onMove={(folder) => runOnSelection((messageIds) => moveToFolder(messageIds, folder, folderId))}
                    onDelete={handleDeleteSelected}
                    isBusy={isBusy}
                    isSelectAllFocused={selection.isSelectAllFocused}
                />
            ) : (
                <ListBar
                    title={title}
                    unreadCount={isStarred ? 0 : currentFolder?.unreadCount}
                    totalCount={isListLoading ? 0 : messages.length}
                    onSelectAll={selection.startWithAll}
                    isSelectAllFocused={selection.isSelectAllFocused}
                />
            )}
            {banner}
            {renderContent()}
        </section>
    )
}
