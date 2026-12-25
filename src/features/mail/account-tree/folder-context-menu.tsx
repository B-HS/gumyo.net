'use client'

import { MailOpen } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, ReactNode } from 'react'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@sharpening/core/components/context-menu'

type FolderContextMenuProps = {
    folderId: number
    children: ReactNode
    onMarkAllRead: (folderId: number) => void
}

export const FolderContextMenu: FC<FolderContextMenuProps> = ({ folderId, children, onMarkAllRead }) => {
    const t = useTranslations('accountMenu')

    return (
        <ContextMenu>
            <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
            <ContextMenuContent>
                <ContextMenuItem onClick={() => onMarkAllRead(folderId)}>
                    <MailOpen aria-hidden='true' />
                    {t('markAllRead')}
                </ContextMenuItem>
            </ContextMenuContent>
        </ContextMenu>
    )
}
