'use client'

import { Folder } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { cn } from '@sharpening/core/lib/cn'
import type { MailboxFolder } from '@entities/mailbox/mailbox.schema'
import { getMoveTargets } from '@features/mail/folder-label/folder-label'
import { BarIconButton } from '@shared/ui/bar-icon-button'

export type MoveMenuProps = {
    folders: MailboxFolder[]
    currentFolderId?: number
    onMove: (folder: MailboxFolder) => void
    disabled?: boolean
    className?: string
}

/** Bar cell that opens the folders a message can move to. */
export const MoveMenu: FC<MoveMenuProps> = ({ folders, currentFolderId, onMove, disabled, className }) => {
    const t = useTranslations()

    const targets = getMoveTargets(folders, currentFolderId)

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <BarIconButton label={t('mail.moveToFolder')} disabled={disabled} className={cn('text-foreground', className)}>
                    <Folder aria-hidden='true' />
                </BarIconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='max-h-72 w-56 overflow-y-auto'>
                <DropdownMenuLabel>{t('mail.moveToFolder')}</DropdownMenuLabel>
                {targets.length === 0 ? <DropdownMenuItem disabled>{t('mail.noFolderTargets')}</DropdownMenuItem> : null}
                {targets.map((folder) => (
                    <DropdownMenuItem key={folder.id} onSelect={() => onMove(folder)}>
                        <Folder aria-hidden='true' />
                        <span className='min-w-0 truncate leading-normal'>{folder.name}</span>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
