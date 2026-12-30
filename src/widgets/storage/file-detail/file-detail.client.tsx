'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { useAssetDetail } from '@entities/drive/drive.query'
import { getItemId, isImageAsset } from '@entities/drive/drive.util'
import { FileDetailPanel } from '@features/storage/file-detail-panel/file-detail-panel'
import { focusDriveItem } from '@features/storage/item-press/focus-item'
import { selectFolderView, useStorageStore } from '@features/storage/store/storage-store'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { useToggleVisibility } from '@widgets/storage/file-detail/use-toggle-visibility'
import { useFolderNavigation } from '@widgets/storage/workspace-data/use-folder-navigation'
import { useLoginRedirect } from '@widgets/storage/workspace-data/use-login-redirect'

type FileDetailProps = { userId: string }

/** Shows the file or folder whose detail is open. The last one stays while the sheet slides out. */
export const FileDetail: FC<FileDetailProps> = ({ userId }) => {
    const { folderId } = useFolderNavigation()
    const { detailItem } = useStorageStore(selectFolderView(folderId))
    const updateFolderView = useStorageStore((state) => state.updateFolderView)
    const [shownItem, setShownItem] = useState(detailItem)
    const [isAskingToPublish, setIsAskingToPublish] = useState(false)
    const t = useTranslations()
    const { pendingIds, toggleVisibility } = useToggleVisibility(userId)

    if (detailItem !== null && detailItem !== shownItem) setShownItem(detailItem)

    const item = detailItem ?? shownItem
    const asset = item?.kind === 'asset' ? item.data : null
    const imageId = item !== null && asset !== null && isImageAsset(item) ? asset.id : null
    const { data: detail, error, isLoadingError } = useAssetDetail(userId, imageId, { isEnabled: detailItem !== null })
    useLoginRedirect([error])

    if (item === null) return null

    const handleRestoreFocus = () => {
        const itemId = getItemId(item)
        if (!focusDriveItem(itemId)) focusDriveItem(itemId, 'tree')
    }

    const handleVisibilityToggle = () => {
        if (asset === null) return
        if (asset.isPublic) void toggleVisibility(asset)
        else setIsAskingToPublish(true)
    }

    return (
        <>
            <FileDetailPanel
                item={item}
                originalUrl={detail?.url ?? null}
                hasOriginalFailed={isLoadingError}
                isVisibilityPending={asset !== null && pendingIds.includes(asset.id)}
                onToggleVisibility={handleVisibilityToggle}
                isOpen={detailItem !== null}
                onClose={() => updateFolderView(folderId, { detailItem: null })}
                onRestoreFocus={handleRestoreFocus}
            />
            {asset === null ? null : (
                <ConfirmDialog
                    open={isAskingToPublish}
                    title={t('publishTitle')}
                    description={t('publishDescription', { name: asset.originalName })}
                    cancelLabel={t('ui.cancel')}
                    confirmLabel={t('publishConfirm')}
                    isDestructive={false}
                    onConfirm={() => void toggleVisibility(asset)}
                    onOpenChange={setIsAskingToPublish}
                />
            )}
        </>
    )
}
