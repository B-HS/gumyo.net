'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { downloadAsset } from '@entities/drive/drive.download'
import { getDriveErrorMessage, isUnauthorizedError } from '@entities/drive/drive.error'
import type { DriveItem } from '@entities/drive/drive.type'
import { toDriveSelection } from '@entities/drive/drive.util'
import { useDriveContext } from '@widgets/storage/workspace-data/use-drive-context'

/** Saves the files of a selection one after another. A file that fails is reported and the next one still starts. */
export const useDownloadItems = (userId: string) => {
    const t = useTranslations()
    const { getMessage, onUnauthorized } = useDriveContext(userId)

    return async (items: readonly DriveItem[]) => {
        const { assetIds, folderIds } = toDriveSelection(items)
        if (folderIds.length > 0) toast.error(t('downloadFolderSkipped'))

        for (const assetId of assetIds) {
            try {
                await downloadAsset(assetId)
            } catch (error) {
                if (isUnauthorizedError(error)) return onUnauthorized()
                toast.error(getDriveErrorMessage(error, getMessage))
            }
        }
    }
}
