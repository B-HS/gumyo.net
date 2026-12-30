'use client'

import { MailOpen } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, ReactElement } from 'react'
import { ActionContextMenu } from '@shared/ui/action-context-menu'

type FolderContextMenuProps = {
    folderId: number
    children: ReactElement
    onMarkAllRead: (folderId: number) => void
}

export const FolderContextMenu: FC<FolderContextMenuProps> = ({ folderId, children, onMarkAllRead }) => {
    const t = useTranslations('accountMenu')

    return (
        <ActionContextMenu
            modal
            items={[
                { key: 'mark-all-read', label: t('markAllRead'), icon: <MailOpen aria-hidden='true' />, onSelect: () => onMarkAllRead(folderId) },
            ]}>
            {children}
        </ActionContextMenu>
    )
}
