'use client'

import { useState } from 'react'
import { useUpdateAsset } from '@entities/drive/drive.query'
import type { DriveAsset } from '@entities/drive/drive.type'
import { useStorageStore } from '@features/storage/store/storage-store'
import { useDriveContext } from '@widgets/storage/workspace-data/use-drive-context'

/** Publishes or hides a file. Each file takes one request at a time, because publishing can copy the file and take long. */
export const useToggleVisibility = (userId: string) => {
    const [pendingIds, setPendingIds] = useState<readonly number[]>([])
    const replaceItem = useStorageStore((state) => state.replaceItem)
    const { mutateAsync } = useUpdateAsset(useDriveContext(userId))

    const toggleVisibility = async ({ id, isPublic }: DriveAsset) => {
        if (pendingIds.includes(id)) return

        setPendingIds((ids) => [...ids, id])
        await mutateAsync({ assetId: id, input: { isPublic: !isPublic } }).then(
            (data) => replaceItem({ kind: 'asset', data }),
            () => undefined,
        )
        setPendingIds((ids) => ids.filter((pendingId) => pendingId !== id))
    }

    return { pendingIds, toggleVisibility }
}
