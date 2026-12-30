'use client'

import { Archive, Folder, Forward, Mail, NotebookPen, OctagonAlert, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { DropdownMenuItem, DropdownMenuSeparator } from '@sharpening/core/components/dropdown-menu'
import type { MailboxFolder } from '@entities/mailbox/mailbox.schema'
import { DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from '@shared/mail/ui/dropdown-menu-sub'

export type MessageMenuItemsProps = {
    onForward?: () => void
    onDelete?: () => void
    onMarkUnread?: () => void
    onArchive?: () => void
    onMoveToSpam?: () => void
    onMove?: (folder: MailboxFolder) => void
    onSendToMemo?: () => void
    moveTargets?: MailboxFolder[]
}

const DESTRUCTIVE_ITEM_CLASS = 'text-destructive focus:bg-destructive/10 focus:text-destructive'

/** Items of the menu of one message. An action without a handler is left out. */
export const MessageMenuItems: FC<MessageMenuItemsProps> = ({
    onForward,
    onDelete,
    onMarkUnread,
    onArchive,
    onMoveToSpam,
    onMove,
    onSendToMemo,
    moveTargets = [],
}) => {
    const t = useTranslations()

    return (
        <>
            {onForward && (
                <DropdownMenuItem onSelect={onForward}>
                    <Forward aria-hidden='true' />
                    {t('mail.forward')}
                </DropdownMenuItem>
            )}
            {onMarkUnread && (
                <DropdownMenuItem onSelect={onMarkUnread}>
                    <Mail aria-hidden='true' />
                    {t('mail.markUnread')}
                </DropdownMenuItem>
            )}
            {onArchive && (
                <DropdownMenuItem onSelect={onArchive}>
                    <Archive aria-hidden='true' />
                    {t('mail.archiveAction')}
                </DropdownMenuItem>
            )}
            {onMove && moveTargets.length > 0 && (
                <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                        <Folder aria-hidden='true' />
                        {t('mail.moveToFolder')}
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className='max-h-72 overflow-y-auto'>
                        {moveTargets.map((folder) => (
                            <DropdownMenuItem key={folder.id} onSelect={() => onMove(folder)}>
                                <Folder aria-hidden='true' />
                                <span className='min-w-0 truncate leading-normal'>{folder.name}</span>
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuSubContent>
                </DropdownMenuSub>
            )}
            {onMoveToSpam && (
                <DropdownMenuItem onSelect={onMoveToSpam}>
                    <OctagonAlert aria-hidden='true' />
                    {t('mail.moveToSpam')}
                </DropdownMenuItem>
            )}
            {onSendToMemo && (
                <DropdownMenuItem onSelect={onSendToMemo}>
                    <NotebookPen aria-hidden='true' />
                    {t('mail.sendToMemo')}
                </DropdownMenuItem>
            )}
            {onDelete && (
                <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className={DESTRUCTIVE_ITEM_CLASS} onSelect={onDelete}>
                        <Trash2 aria-hidden='true' />
                        {t('common.delete')}
                    </DropdownMenuItem>
                </>
            )}
        </>
    )
}
