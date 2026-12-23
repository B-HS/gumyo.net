'use client'

import type { FC } from 'react'
import { FolderPlusIcon, HouseIcon } from '@phosphor-icons/react'
import { Button } from '@sharpening/core/components/button'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import type { DriveAsset, DriveFolder, DriveQuota } from '@entities/drive/type'
import { useT } from '@shared/provider/i18n-provider'
import { useStorageStore } from '@shared/store/storage-store'
import { LoadErrorAlert } from '@shared/ui/load-error-alert'
import { cn } from '@shared/util/utils'
import { TreeNode } from '@/features/storage/file-tree/tree-node'
import { TreeFileNode } from '@/features/storage/file-tree/tree-file-node'
import { QuotaBar } from '@/features/storage/file-tree/quota-bar'
import { TreeSkeleton } from '@/features/storage/file-tree/tree-skeleton'

type FileTreeProps = {
    userId: string
    folders: DriveFolder[]
    assets: DriveAsset[]
    quota?: DriveQuota | null
    isLoading: boolean
    isError: boolean
    isRetrying: boolean
    onRetry: () => void
    onCreateFolder: () => void
}

const FileTree: FC<FileTreeProps> = ({ userId, folders, assets, quota, isLoading, isError, isRetrying, onRetry, onCreateFolder }) => {
    const { t } = useT()
    const { currentFolderId, setCurrentFolderId } = useStorageStore()
    const isRoot = currentFolderId === null

    const renderTreeBody = () => {
        if (isLoading) {
            return (
                <div role='status' aria-busy='true' aria-label={t.loading} className='py-1'>
                    <TreeSkeleton />
                </div>
            )
        }

        if (isError) {
            return (
                <LoadErrorAlert
                    title={t.loadError}
                    description={t.loadErrorDescription}
                    retryLabel={t.retry}
                    loadingLabel={t.loading}
                    onRetry={onRetry}
                    isRetrying={isRetrying}
                    className='p-2'
                />
            )
        }

        return (
            <div className='py-1'>
                {folders.map((folder) => (
                    <TreeNode key={folder.id} userId={userId} folder={folder} depth={0} />
                ))}
                {assets.map((asset) => (
                    <TreeFileNode key={asset.id} asset={asset} depth={0} />
                ))}
            </div>
        )
    }

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <div className='flex h-sub-bar shrink-0 items-stretch border-b border-sidebar-border'>
                <button
                    type='button'
                    onClick={() => !isRoot && setCurrentFolderId(null)}
                    aria-current={isRoot ? 'page' : undefined}
                    className={cn(
                        'flex min-w-0 flex-1 items-center gap-2 ps-3 pe-2 text-xs leading-none font-medium transition-colors focus-visible:-outline-offset-1',
                        isRoot
                            ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground'
                            : 'text-sidebar-foreground hover:bg-sidebar-accent/70',
                    )}>
                    <HouseIcon aria-hidden='true' className='size-4 shrink-0' />
                    <span className='truncate leading-normal'>{t.home}</span>
                </button>
                <Button type='button' variant='ghost' size='bar' onClick={onCreateFolder} className='border-s border-sidebar-border'>
                    <FolderPlusIcon aria-hidden='true' />
                    {t.newFolder}
                </Button>
            </div>
            <VirtualScroll mode='container' className='min-h-0 flex-1' viewportClassName='h-full'>
                {renderTreeBody()}
            </VirtualScroll>
            {quota && <QuotaBar quota={quota} />}
        </div>
    )
}

export { FileTree }
