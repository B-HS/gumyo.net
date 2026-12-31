'use client'

import { useDroppable } from '@dnd-kit/core'
import { House } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { SidebarNavItem } from '@sharpening/core/components/sidebar'
import { cn } from '@sharpening/core/lib/cn'
import { DRIVE_ROOT_FOLDER_ID } from '@entities/drive/drive.constant'
import { createDropId } from '@features/storage/drag-item/drag-item'

export type FolderTreeHomeProps = { isCurrent: boolean; canDrop: boolean; onOpen: () => void }

export const FolderTreeHome: FC<FolderTreeHomeProps> = ({ isCurrent, canDrop, onOpen }) => {
    const t = useTranslations()
    const { setNodeRef, isOver } = useDroppable({ id: createDropId('tree', null), data: { folderId: null }, disabled: !canDrop })

    return (
        <SidebarNavItem
            asChild
            isActive={isCurrent}
            icon={<House aria-hidden='true' />}
            className={cn('h-full min-w-0 flex-1 gap-2 px-3', isOver && 'bg-sidebar-accent ring-1 ring-signal ring-inset')}>
            <button ref={setNodeRef} type='button' onClick={onOpen} data-drive-place='tree' data-drive-item-id={DRIVE_ROOT_FOLDER_ID}>
                {t('ui.home')}
            </button>
        </SidebarNavItem>
    )
}
