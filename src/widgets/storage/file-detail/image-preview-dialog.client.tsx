'use client'

import { type FC, useEffect, useEffectEvent, useState } from 'react'
import { useAssetDetail } from '@entities/drive/drive.query'
import { ImagePreview } from '@features/storage/image-preview/image-preview'
import { focusDriveItem } from '@features/storage/item-press/focus-item'
import { useStorageStore } from '@features/storage/store/storage-store'
import { useLoginRedirect } from '@widgets/storage/workspace-data/use-login-redirect'

type ImagePreviewDialogProps = { userId: string }

/** Shows the image that the store asks to preview. The last one stays while the dialog closes, and the focus goes back to its card or row. */
export const ImagePreviewDialog: FC<ImagePreviewDialogProps> = ({ userId }) => {
    const dialog = useStorageStore((state) => state.dialog)
    const closeDialog = useStorageStore((state) => state.closeDialog)
    const preview = dialog?.kind === 'preview' ? dialog : null
    const [shownPreview, setShownPreview] = useState(preview)

    if (preview !== null && preview !== shownPreview) setShownPreview(preview)

    const isOpen = preview !== null
    const { asset, place } = preview ?? shownPreview ?? {}
    const { data: detail, error, isLoadingError } = useAssetDetail(userId, asset?.id ?? null, { isEnabled: isOpen })
    useLoginRedirect([error])

    const restoreFocus = useEffectEvent(() => asset !== undefined && focusDriveItem(String(asset.id), place))

    useEffect(() => {
        if (!isOpen) restoreFocus()
    }, [isOpen])

    if (asset === undefined) return null

    return (
        <ImagePreview
            asset={asset}
            originalUrl={detail?.url ?? null}
            hasOriginalFailed={isLoadingError}
            isOpen={isOpen}
            onOpenChange={(isNextOpen) => !isNextOpen && closeDialog()}
        />
    )
}
