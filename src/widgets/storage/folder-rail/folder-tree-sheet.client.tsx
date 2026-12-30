'use client'

import { useTranslations } from 'next-intl'
import { type FC, useEffect } from 'react'
import { useStorageStore } from '@features/storage/store/storage-store'
import { useIsMobile } from '@shared/hooks/use-media-query'
import { BarSheet } from '@shared/ui/bar-sheet'
import { FolderTreePanel } from '@widgets/storage/folder-rail/folder-tree-panel.client'

type FolderTreeSheetProps = { userId: string }

/** The folder tree on a phone. It closes when the window becomes wide enough for the rail. */
export const FolderTreeSheet: FC<FolderTreeSheetProps> = ({ userId }) => {
    const t = useTranslations()
    const isMobile = useIsMobile()
    const isOpen = useStorageStore((state) => state.isTreeSheetOpen)
    const setTreeSheetOpen = useStorageStore((state) => state.setTreeSheetOpen)

    useEffect(() => {
        if (!isMobile) return
        return () => setTreeSheetOpen(false)
    }, [isMobile, setTreeSheetOpen])

    return (
        <BarSheet
            isFilled
            isOpen={isOpen && isMobile}
            size='menu'
            title={t('folders')}
            description={t('breadcrumbLabel')}
            closeLabel={t('ui.close')}
            onOpenChange={setTreeSheetOpen}>
            <FolderTreePanel userId={userId} />
        </BarSheet>
    )
}
