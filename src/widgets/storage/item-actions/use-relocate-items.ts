'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { moveDriveItems } from '@entities/drive/drive.api'
import { DRIVE_ITEMS_LIMIT } from '@entities/drive/drive.constant'
import { getDriveErrorMessage } from '@entities/drive/drive.error'
import type { DriveItem } from '@entities/drive/drive.type'
import { splitDriveSelection, toDriveSelection } from '@entities/drive/drive.util'
import { useStorageStore } from '@features/storage/store/storage-store'
import { ApiError } from '@shared/api/api-error'
import { QUERY_KEY } from '@shared/query/query-key'
import { runDriveBatches } from '@widgets/storage/item-actions/run-drive-batches'
import { useDriveContext } from '@widgets/storage/workspace-data/use-drive-context'

/** Moves files and folders into one folder, or to the top level for `null`. It resolves to `false` when nothing was moved. */
export const useRelocateItems = (userId: string) => {
    const t = useTranslations()
    const queryClient = useQueryClient()
    const { getMessage, onUnauthorized } = useDriveContext(userId)
    const forgetItems = useStorageStore((state) => state.forgetItems)

    return async (items: readonly DriveItem[], targetFolderId: string | null) => {
        const { done, failed, isLoginEnded } = await runDriveBatches({
            batches: splitDriveSelection(toDriveSelection(items), DRIVE_ITEMS_LIMIT),
            send: (batch) => moveDriveItems({ ...batch, targetFolderId }),
        })

        forgetItems(done.map(({ id }) => String(id)))
        void queryClient.invalidateQueries({ queryKey: QUERY_KEY.DRIVE.USER(userId), refetchType: isLoginEnded ? 'none' : 'active' })

        const [firstFailure] = failed
        if (isLoginEnded) onUnauthorized()
        else if (firstFailure === undefined) toast.success(t('moveSuccess'))
        else if (done.length === 0) toast.error(getDriveErrorMessage(new ApiError(firstFailure.code), getMessage))
        else toast.error(t('movePartialFail', { total: items.length, failed: failed.length }))

        return done.length > 0
    }
}
