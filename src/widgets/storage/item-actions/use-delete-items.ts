'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { deleteDriveItems } from '@entities/drive/drive.api'
import { listFolderAndDescendantIds } from '@entities/drive/drive.folder'
import { folderTreeQueryOptions } from '@entities/drive/drive.query'
import type { DriveItem } from '@entities/drive/drive.type'
import { getItemId, splitDriveSelection, toDriveSelection } from '@entities/drive/drive.util'
import { findSurvivingFolderId } from '@features/storage/folder-data/folder-data'
import { useStorageStore } from '@features/storage/store/storage-store'
import { QUERY_KEY } from '@shared/query/query-key'
import { FOLDER_PARAM } from '@shared/storage/constants/site'
import { runDriveBatches } from '@widgets/storage/item-actions/run-drive-batches'
import { parseFolderParam } from '@widgets/storage/workspace-data/folder-href'
import { useDriveContext } from '@widgets/storage/workspace-data/use-drive-context'
import { useFolderNavigation } from '@widgets/storage/workspace-data/use-folder-navigation'

const DELETE_BATCH_SIZE = 10
const PROGRESS_CLEAR_DELAY_MS = 2000

let lastDeletion: Promise<void> = Promise.resolve()

const runAfterLastDeletion = (run: () => Promise<void>) => {
    const deletion = lastDeletion.then(run)
    lastDeletion = deletion.catch(() => undefined)
    return deletion
}

const readOpenFolderId = () => parseFolderParam(new URLSearchParams(window.location.search).get(FOLDER_PARAM))

const deselectItems = (items: readonly DriveItem[]) => {
    const { folderView, updateFolderView } = useStorageStore.getState()
    const itemIds = new Set(items.map(getItemId))
    updateFolderView(folderView.folderId, { selectedItems: folderView.selectedItems.filter((item) => !itemIds.has(getItemId(item))) })
}

const clearProgressLater = (id: string) =>
    setTimeout(() => {
        const { deleteProgress, setDeleteProgress } = useStorageStore.getState()
        if (deleteProgress?.id === id) setDeleteProgress(null)
    }, PROGRESS_CLEAR_DELAY_MS)

/** Deletes files and folders in small parts and reports the progress to the store. A deletion waits for the one before it. */
export const useDeleteItems = (userId: string) => {
    const t = useTranslations()
    const queryClient = useQueryClient()
    const { onUnauthorized } = useDriveContext(userId)
    const { openFolder } = useFolderNavigation()
    const forgetItems = useStorageStore((state) => state.forgetItems)
    const setDeleteProgress = useStorageStore((state) => state.setDeleteProgress)

    const runDeletion = async (items: readonly DriveItem[]) => {
        const progress = { id: crypto.randomUUID(), total: items.length }
        const folders = queryClient.getQueryData(folderTreeQueryOptions(userId).queryKey) ?? []
        setDeleteProgress({ ...progress, current: 0, failed: 0 })

        const { done, failed, isLoginEnded } = await runDriveBatches({
            batches: splitDriveSelection(toDriveSelection(items), DELETE_BATCH_SIZE),
            send: deleteDriveItems,
            onProgress: (sum) => setDeleteProgress({ ...progress, current: sum.done.length + sum.failed.length, failed: sum.failed.length }),
        })
        const deletedFolderIds = done.flatMap((item) => (item.kind === 'folder' ? [item.id] : []))
        const deletedTreeIds = deletedFolderIds.flatMap((id) => listFolderAndDescendantIds(folders, id))

        forgetItems([...done.map(({ id }) => String(id)), ...deletedTreeIds], deletedTreeIds)
        if (deletedFolderIds.length > 0) openFolder(findSurvivingFolderId(folders, deletedFolderIds, readOpenFolderId()), { isReplaced: true })
        void queryClient.invalidateQueries({ queryKey: QUERY_KEY.DRIVE.USER(userId), refetchType: isLoginEnded ? 'none' : 'active' })

        if (isLoginEnded) {
            setDeleteProgress(null)
            onUnauthorized()
            return
        }

        setDeleteProgress({ ...progress, current: progress.total, failed: failed.length })
        clearProgressLater(progress.id)
        if (failed.length > 0) toast.error(t('deletePartialFail', { total: progress.total, failed: failed.length }))
    }

    return (items: readonly DriveItem[]) => {
        deselectItems(items)
        return runAfterLastDeletion(() => runDeletion(items))
    }
}
