'use client'

import { FolderPlus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, PropsWithChildren, RefObject } from 'react'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import type { DriveQuota } from '@entities/drive/drive.type'
import { QuotaBar } from '@features/quota-bar/quota-bar'
import { FolderTreeHome } from '@features/storage/folder-tree/folder-tree-home'
import { BarButton } from '@shared/ui/bar-button'

export type FolderTreeProps = PropsWithChildren<{
    isHomeCurrent: boolean
    canDropHome: boolean
    quota?: Pick<DriveQuota, 'used' | 'total'>
    listRef?: RefObject<HTMLDivElement | null>
    onOpenHome: () => void
    onCreateFolder: () => void
}>

/** The folder list between its two bars. Only the list scrolls. The storage use is left out until `quota` is known. */
export const FolderTree: FC<FolderTreeProps> = ({ isHomeCurrent, canDropHome, quota, listRef, onOpenHome, onCreateFolder, children }) => {
    const t = useTranslations()

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <div className='flex h-sub-bar shrink-0 items-stretch border-b border-sidebar-border'>
                <FolderTreeHome isCurrent={isHomeCurrent} canDrop={canDropHome} onOpen={onOpenHome} />
                <BarButton label={t('newFolder')} icon={<FolderPlus />} className='border-sidebar-border' onClick={onCreateFolder} />
            </div>
            <VirtualScroll mode='container' className='min-h-0 flex-1' viewportClassName='h-full'>
                <div ref={listRef} tabIndex={-1} className='py-1 outline-none'>
                    {children}
                </div>
            </VirtualScroll>
            {quota ? (
                <QuotaBar used={quota.used} total={quota.total} label={t('storageUsage')} className='h-sub-bar border-t border-sidebar-border px-3' />
            ) : null}
        </div>
    )
}
