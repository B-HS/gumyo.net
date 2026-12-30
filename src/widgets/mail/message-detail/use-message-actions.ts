'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { mailboxFoldersQueryOptions } from '@entities/mailbox/mailbox-folder.query'
import { useMarkMessagesUnread } from '@entities/mailbox/mailbox-message.mutation'
import type { MailboxFolder, MailboxMessage } from '@entities/mailbox/mailbox.schema'
import { getMoveTargets } from '@features/mail/folder-label/folder-label'
import { useFolderName } from '@features/mail/folder-label/use-folder-name'
import { useMoveMessagesWithUndo } from '@widgets/mail/message-actions/use-move-messages-with-undo'

/** Actions of the menu of one message. An action is left out until the message and the folder it needs are known. */
export const useMessageActions = (message: Pick<MailboxMessage, 'id' | 'accountId' | 'folderId'> | undefined) => {
    const t = useTranslations('mail')
    const { data: folders = [] } = useQuery(mailboxFoldersQueryOptions(message?.accountId))
    const markUnread = useMarkMessagesUnread()
    const getFolderName = useFolderName()
    const { moveMessages } = useMoveMessagesWithUndo()

    if (!message) return { moveTargets: [] }

    const { id, folderId } = message
    const archiveFolder = folders.find(({ type }) => type === 'archive')
    const spamFolder = folders.find(({ type }) => type === 'spam')
    const namedFolders = folders.map((folder) => ({ ...folder, name: getFolderName(folder) }))

    const moveMessage = (targetFolderId: number, notice: string) =>
        moveMessages({ messageIds: [id], targetFolderId, notice, sourceFolderId: folderId })

    return {
        moveTargets: getMoveTargets(namedFolders, folderId),
        onMarkUnread: () => markUnread.mutate([id]),
        onArchive: archiveFolder && (() => moveMessage(archiveFolder.id, t('archived'))),
        onMoveToSpam: spamFolder && (() => moveMessage(spamFolder.id, t('movedToSpam'))),
        onMove: (folder: MailboxFolder) => moveMessage(folder.id, t('movedToFolder', { folder: folder.name })),
    }
}
