'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useIsMobile } from '@shared/hooks/use-media-query'
import { FolderTreePanel } from '@widgets/storage/folder-rail/folder-tree-panel.client'

type FolderRailProps = { userId: string }

export const FolderRail: FC<FolderRailProps> = ({ userId }) => {
    const t = useTranslations()
    const isMobile = useIsMobile()

    if (isMobile) return null

    return (
        <aside
            aria-label={t('folders')}
            className='hidden w-rail shrink-0 flex-col border-e border-sidebar-border bg-sidebar text-sidebar-foreground md:flex'>
            <FolderTreePanel userId={userId} />
        </aside>
    )
}
