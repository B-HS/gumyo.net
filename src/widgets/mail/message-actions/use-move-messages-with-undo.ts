'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { useMoveMessages } from '@entities/mailbox/mailbox-message.mutation'

type MoveRequest = {
    messageIds: number[]
    targetFolderId: number
    /** Text of the toast after the move. */
    notice: string
    /** Folder that an undo moves the messages back to. The toast offers no undo without it. */
    sourceFolderId?: number
}

/** Moves messages and offers to take the move back. A refused move stays silent here, because the mutation reports it. */
export const useMoveMessagesWithUndo = () => {
    const t = useTranslations('mail')
    const { mutate, mutateAsync, isPending } = useMoveMessages()

    const moveMessages = async ({ messageIds, targetFolderId, notice, sourceFolderId }: MoveRequest) => {
        try {
            await mutateAsync({ messageIds, targetFolderId })
        } catch {
            return
        }
        if (sourceFolderId === undefined) {
            toast.success(notice)
            return
        }
        toast.success(notice, {
            action: { label: t('undo'), onClick: () => mutate({ messageIds, targetFolderId: sourceFolderId }) },
        })
    }

    return { moveMessages, isMoving: isPending }
}
