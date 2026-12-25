'use client'

import { useTranslations } from 'next-intl'
import type { FC, ReactElement, RefObject } from 'react'
import { listChildFolders } from '@entities/drive/drive.folder'
import { useAssetList } from '@entities/drive/drive.query'
import type { DriveFolderContent, DriveItem } from '@entities/drive/drive.type'
import { FolderTreeFileRow } from '@features/storage/folder-tree/folder-tree-file-row'
import { FolderTreeRow } from '@features/storage/folder-tree/folder-tree-row'
import { FolderTreeSkeleton } from '@features/storage/folder-tree/folder-tree-skeleton'
import { selectFolderView, useStorageStore } from '@features/storage/store/storage-store'
import { useIsMobile } from '@shared/hooks/use-media-query'
import { LoadError } from '@shared/ui/load-error'
import { DriveItemMenu } from '@widgets/storage/item-menu/drive-item-menu.client'
import { createTreeFilesQuery } from '@widgets/storage/workspace-data/drive-list-query'
import { useFolderNavigation } from '@widgets/storage/workspace-data/use-folder-navigation'
import { useLoginRedirect } from '@widgets/storage/workspace-data/use-login-redirect'

type FolderBranchProps = {
    userId: string
    parentId: string | null
    depth?: number
    folders: readonly DriveFolderContent[]
    listRef: RefObject<HTMLDivElement | null>
    canDropInto: (folderId: string) => boolean
}

const MAX_SKELETON_COUNT = 6

/** One level of the tree: the folders of `parentId`, then its files. The files of a folder are read only while the folder is expanded. */
export const FolderBranch: FC<FolderBranchProps> = ({ userId, parentId, depth = 0, folders, listRef, canDropInto }) => {
    const t = useTranslations()
    const isMobile = useIsMobile()
    const { folderId, openFolder } = useFolderNavigation()
    const { selectedItems } = useStorageStore(selectFolderView(folderId))
    const expandedFolderIds = useStorageStore((state) => state.expandedFolderIds)
    const setFolderExpanded = useStorageStore((state) => state.setFolderExpanded)
    const setTreeSheetOpen = useStorageStore((state) => state.setTreeSheetOpen)
    const updateFolderView = useStorageStore((state) => state.updateFolderView)
    const filesQuery = useAssetList(userId, createTreeFilesQuery(parentId))

    const fileCount = folders.find(({ id }) => id === parentId)?.assetCount ?? MAX_SKELETON_COUNT

    const renderMenu = (item: DriveItem, trigger: ReactElement) => (
        <DriveItemMenu userId={userId} item={item} place='tree'>
            {trigger}
        </DriveItemMenu>
    )

    const handleOpen = (id: string) => {
        openFolder(id)
        setTreeSheetOpen(false)
    }

    useLoginRedirect([filesQuery.error])

    return (
        <ul>
            {listChildFolders(folders, parentId).map((folder) => {
                const isExpanded = expandedFolderIds.includes(folder.id)

                return (
                    <li key={folder.id}>
                        <FolderTreeRow
                            folder={folder}
                            depth={depth}
                            isExpanded={isExpanded}
                            isCurrent={folder.id === folderId}
                            isMobile={isMobile}
                            canDrop={canDropInto(folder.id)}
                            renderMenu={renderMenu}
                            onOpen={() => handleOpen(folder.id)}
                            onExpandedChange={(isNextExpanded) => setFolderExpanded(folder.id, isNextExpanded)}
                        />
                        {isExpanded ? (
                            <FolderBranch
                                userId={userId}
                                parentId={folder.id}
                                depth={depth + 1}
                                folders={folders}
                                listRef={listRef}
                                canDropInto={canDropInto}
                            />
                        ) : null}
                    </li>
                )
            })}
            {filesQuery.data?.data.map((asset) => (
                <li key={asset.id}>
                    <FolderTreeFileRow
                        asset={asset}
                        depth={depth}
                        isSelected={selectedItems.some(({ kind, data }) => kind === 'asset' && data.id === asset.id)}
                        renderMenu={renderMenu}
                        onSelect={(item) => updateFolderView(folderId, { selectedItems: [item], detailItem: item })}
                    />
                </li>
            ))}
            {filesQuery.isPending && fileCount > 0 ? (
                <li>
                    <FolderTreeSkeleton count={Math.min(fileCount, MAX_SKELETON_COUNT)} depth={depth} />
                </li>
            ) : null}
            {filesQuery.isLoadingError ? (
                <li>
                    <LoadError
                        title={t('loadError')}
                        description={t('loadErrorDescription')}
                        retryLabel={t('retry')}
                        busyLabel={t('ui.loading')}
                        nextFocusRef={listRef}
                        onRetry={() => filesQuery.refetch()}
                        className='p-2'
                    />
                </li>
            ) : null}
        </ul>
    )
}
