'use client'

import { useLocale } from 'next-intl'
import dynamic from 'next/dynamic'
import type { FC } from 'react'
import type { ItemDialogProps } from '@widgets/storage/item-dialogs/item-dialogs.type'
import { returnFocus } from '@widgets/storage/item-dialogs/return-focus'

const MemoClipDialog = dynamic(async () => (await import('@features/memo-clip/memo-clip-dialog.client')).MemoClipDialog, { ssr: false })

/** Sends a file to a memo. The file stays where it is and is not copied. */
export const MemoDialog: FC<ItemDialogProps<'memo'>> = ({ open, dialog: { asset, place }, onOpenChange }) => {
    const locale = useLocale()

    if (!open) return null

    return (
        <MemoClipDialog
            source={{ target: { kind: 'file', assetId: asset.id }, title: asset.originalName }}
            locale={locale}
            onClose={() => onOpenChange(false)}
            onCloseAutoFocus={(event) => returnFocus(event, { itemId: String(asset.id), place })}
        />
    )
}
