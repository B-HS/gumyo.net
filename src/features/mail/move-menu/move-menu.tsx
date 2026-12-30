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
import { MoveMenuItems } from '@features/mail/move-menu/move-menu-items'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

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
            <DropdownMenuContent align='end' className='flex max-h-72 w-56 flex-col p-0'>
                <ScrollFrame contentClassName='p-1'>
                    <DropdownMenuLabel>{t('mail.moveToFolder')}</DropdownMenuLabel>
                    {targets.length === 0 ? <DropdownMenuItem disabled>{t('mail.noFolderTargets')}</DropdownMenuItem> : null}
                    <MoveMenuItems targets={targets} onMove={onMove} />
                </ScrollFrame>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
