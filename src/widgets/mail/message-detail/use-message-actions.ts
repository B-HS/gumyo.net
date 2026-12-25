'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { mailboxFoldersQueryOptions } from '@entities/mailbox/mailbox-folder.query'
import { useMarkMessagesUnread, useMoveMessages } from '@entities/mailbox/mailbox-message.mutation'
import type { MailboxFolder, MailboxMessage } from '@entities/mailbox/mailbox.schema'
import { getFolderLabelKey, getMoveTargets } from '@features/mail/folder-label/folder-label'

/** Actions of the menu of one message. An action is left out until the message and the folder it needs are known. */
export const useMessageActions = (message: Pick<MailboxMessage, 'id' | 'accountId' | 'folderId'> | undefined) => {
    const t = useTranslations('mail')
    const { data: folders = [] } = useQuery(mailboxFoldersQueryOptions(message?.accountId))
    const markUnread = useMarkMessagesUnread()
    const moveMessages = useMoveMessages()

    if (!message) return { moveTargets: [] }

    const { id, folderId } = message
    const archiveFolder = folders.find(({ type }) => type === 'archive')
    const spamFolder = folders.find(({ type }) => type === 'spam')
    const namedFolders = folders.map((folder) => {
        const labelKey = getFolderLabelKey(folder)
        return labelKey ? { ...folder, name: t(labelKey) } : folder
    })

    const moveWithUndo = async (targetFolderId: number, notice: string) => {
        try {
            await moveMessages.mutateAsync({ messageIds: [id], targetFolderId })
        } catch {
            return
        }
        toast.success(notice, {
            action: { label: t('undo'), onClick: () => moveMessages.mutate({ messageIds: [id], targetFolderId: folderId }) },
        })
    }

    return {
        moveTargets: getMoveTargets(namedFolders, folderId),
        onMarkUnread: () => markUnread.mutate([id]),
        onArchive: archiveFolder && (() => moveWithUndo(archiveFolder.id, t('archived'))),
        onMoveToSpam: spamFolder && (() => moveWithUndo(spamFolder.id, t('movedToSpam'))),
        onMove: (folder: MailboxFolder) => moveWithUndo(folder.id, t('movedToFolder', { folder: folder.name })),
    }
}
