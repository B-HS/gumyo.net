'use client'

import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'
import {
    applyAllRead,
    applyDeletion,
    applyMove,
    applyReadChange,
    applyStarChange,
    expireMailbox,
    refetchFilteredLists,
    refetchFolders,
    refetchMailbox,
    refetchMessageLists,
    removeMessageDetails,
    snapshotMailbox,
} from '@entities/mailbox/mailbox-message-cache'
import { requestMailbox } from '@entities/mailbox/mailbox-request'
import { mailboxAcknowledgementSchema } from '@entities/mailbox/mailbox.schema'
import type { MailboxMessageListParams, MarkAllMessagesReadParams, MoveMessagesParams } from '@entities/mailbox/mailbox.type'

type MailboxSnapshot = Awaited<ReturnType<typeof snapshotMailbox>>

type MessageMutation<Input> = {
    mutationFn: (input: Input) => Promise<unknown>
    apply: (queryClient: QueryClient, input: Input) => void
    onSuccess: (queryClient: QueryClient, input: Input, snapshot: MailboxSnapshot) => void
    getBatchedIds?: (input: Input) => readonly number[]
    hasFolderCancel?: boolean
}

type FlagMutation = {
    action: 'mark-read' | 'mark-unread' | 'star' | 'unstar'
    apply: (queryClient: QueryClient, messageIds: number[]) => void
    leftFilter: Pick<MailboxMessageListParams, 'isRead' | 'isStarred'>
}

const MESSAGE_BATCH_SIZE = 100

const postMessageAction = async (action: string, body: unknown) =>
    requestMailbox(`/messages/${action}`, mailboxAcknowledgementSchema, { method: 'POST', body })

const postInBatches = async (action: string, messageIds: readonly number[], extraBody: { targetFolderId?: number } = {}) => {
    for (let start = 0; start < messageIds.length; start += MESSAGE_BATCH_SIZE) {
        await postMessageAction(action, { messageIds: messageIds.slice(start, start + MESSAGE_BATCH_SIZE), ...extraBody })
    }
}

const useMessageMutation = <Input>({ mutationFn, apply, onSuccess, getBatchedIds = () => [], hasFolderCancel = false }: MessageMutation<Input>) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (input: Input) => mutationFn(input),
        onMutate: async (input: Input) => {
            const snapshot = await snapshotMailbox(queryClient, hasFolderCancel)
            apply(queryClient, input)
            return snapshot
        },
        onSuccess: (_output, input, snapshot) => onSuccess(queryClient, input, snapshot),
        onError: (_error, input, snapshot) => {
            const isPartlySaved = getBatchedIds(input).length > MESSAGE_BATCH_SIZE
            snapshot?.restore()
            if (isPartlySaved) expireMailbox(queryClient)
            if (isPartlySaved || snapshot?.wasListFetching) refetchMessageLists(queryClient)
            if (isPartlySaved || snapshot?.wasFolderFetching) refetchFolders(queryClient)
        },
    })
}

const useFlagMutation = ({ action, apply, leftFilter }: FlagMutation) =>
    useMessageMutation<number[]>({
        mutationFn: (messageIds) => postInBatches(action, messageIds),
        apply,
        getBatchedIds: (messageIds) => messageIds,
        onSuccess: (queryClient, _messageIds, { wasListFetching }) => {
            expireMailbox(queryClient)
            if (wasListFetching) {
                refetchMessageLists(queryClient)
                return
            }
            refetchFilteredLists(queryClient, leftFilter)
        },
    })

/** Marks messages as read. Every hook in this file changes the page first and puts it back on failure. The failure toast comes from the site. */
export const useMarkMessagesRead = () =>
    useFlagMutation({
        action: 'mark-read',
        apply: (queryClient, messageIds) => applyReadChange(queryClient, messageIds, true),
        leftFilter: { isRead: false },
    })

export const useMarkMessagesUnread = () =>
    useFlagMutation({
        action: 'mark-unread',
        apply: (queryClient, messageIds) => applyReadChange(queryClient, messageIds, false),
        leftFilter: { isRead: true },
    })

export const useStarMessages = () =>
    useFlagMutation({
        action: 'star',
        apply: (queryClient, messageIds) => applyStarChange(queryClient, messageIds, true),
        leftFilter: { isStarred: false },
    })

export const useUnstarMessages = () =>
    useFlagMutation({
        action: 'unstar',
        apply: (queryClient, messageIds) => applyStarChange(queryClient, messageIds, false),
        leftFilter: { isStarred: true },
    })

export const useMarkAllMessagesRead = () =>
    useMessageMutation<MarkAllMessagesReadParams>({
        mutationFn: (params) => postMessageAction('mark-all-read', params),
        apply: applyAllRead,
        hasFolderCancel: true,
        onSuccess: refetchMailbox,
    })

export const useMoveMessages = () =>
    useMessageMutation<MoveMessagesParams>({
        mutationFn: ({ messageIds, targetFolderId }) => postInBatches('move', messageIds, { targetFolderId }),
        apply: applyMove,
        getBatchedIds: ({ messageIds }) => messageIds,
        hasFolderCancel: true,
        onSuccess: refetchMailbox,
    })

export const useDeleteMessages = () =>
    useMessageMutation<number[]>({
        mutationFn: (messageIds) => postInBatches('delete', messageIds),
        apply: applyDeletion,
        getBatchedIds: (messageIds) => messageIds,
        onSuccess: (queryClient, messageIds) => {
            removeMessageDetails(queryClient, messageIds)
            expireMailbox(queryClient)
            refetchMessageLists(queryClient)
        },
    })
