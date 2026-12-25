'use client'

import { useDndContext } from '@dnd-kit/core'
import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { useFolderTree, useQuota } from '@entities/drive/drive.query'
import type { DriveFolderContent } from '@entities/drive/drive.type'
import { canDropItems, readDraggedItems } from '@features/storage/drag-item/drag-item'
import { FolderTree } from '@features/storage/folder-tree/folder-tree'
import { FolderTreeSkeleton } from '@features/storage/folder-tree/folder-tree-skeleton'
import { useStorageStore } from '@features/storage/store/storage-store'
import { LoadError } from '@shared/ui/load-error'
import { FolderBranch } from '@widgets/storage/folder-rail/folder-branch.client'
import { useFolderNavigation } from '@widgets/storage/workspace-data/use-folder-navigation'
import { useLoginRedirect } from '@widgets/storage/workspace-data/use-login-redirect'

type FolderTreePanelProps = { userId: string }

const NO_FOLDERS: readonly DriveFolderContent[] = []

/** The folder tree with its data. The rail of a wide screen and the sheet of a phone show the same one. */
export const FolderTreePanel: FC<FolderTreePanelProps> = ({ userId }) => {
    const listRef = useRef<HTMLDivElement>(null)

    const t = useTranslations()
    const { folderId, openFolder } = useFolderNavigation()
    const { active } = useDndContext()
    const openDialog = useStorageStore((state) => state.openDialog)
    const setTreeSheetOpen = useStorageStore((state) => state.setTreeSheetOpen)
    const treeQuery = useFolderTree(userId)
    const quotaQuery = useQuota(userId)

    const folders = treeQuery.data ?? NO_FOLDERS
    const draggedItems = readDraggedItems(active?.data.current)
    const canDropInto = (targetFolderId: string | null) => draggedItems === null || canDropItems(draggedItems, targetFolderId, folders)

    const handleOpenHome = () => {
        openFolder(null)
        setTreeSheetOpen(false)
    }

    useLoginRedirect([treeQuery.error, quotaQuery.error])

    return (
        <FolderTree
            isHomeCurrent={folderId === null}
            canDropHome={canDropInto(null)}
            quota={quotaQuery.data}
            listRef={listRef}
            onOpenHome={handleOpenHome}
            onCreateFolder={() => openDialog({ kind: 'create-folder', parentId: folderId })}>
            {treeQuery.isLoadingError ? (
                <LoadError
                    title={t('loadError')}
                    description={t('loadErrorDescription')}
                    retryLabel={t('retry')}
                    busyLabel={t('ui.loading')}
                    nextFocusRef={listRef}
                    onRetry={() => treeQuery.refetch()}
                    className='p-2'
                />
            ) : null}
            {treeQuery.isPending ? (
                <FolderTreeSkeleton />
            ) : (
                <FolderBranch userId={userId} parentId={null} folders={folders} listRef={listRef} canDropInto={canDropInto} />
            )}
        </FolderTree>
    )
}
