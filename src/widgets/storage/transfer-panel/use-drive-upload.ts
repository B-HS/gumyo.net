'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { DRIVE_ERROR_MESSAGE_KEY, getDriveErrorMessage, isUnauthorizedError } from '@entities/drive/drive.error'
import { useQuota } from '@entities/drive/drive.query'
import { uploadDriveFile, validateBeforeUpload } from '@entities/drive/drive.upload'
import { useStorageStore } from '@features/storage/store/storage-store'
import { createUploadQueue } from '@features/storage/upload-queue/create-upload-queue'
import { QUERY_KEY } from '@shared/query/query-key'
import { useDriveContext } from '@widgets/storage/workspace-data/use-drive-context'

const MAX_CONCURRENT_UPLOADS = 5
const PROGRESS_INTERVAL_MS = 100
const FULL_PERCENT = 100

const uploadQueue = createUploadQueue({ limit: MAX_CONCURRENT_UPLOADS, run: (upload: () => Promise<void>) => upload() })

const getUploadStatus = (id: string) => useStorageStore.getState().uploads.find((upload) => upload.id === id)?.status

const failUnfinishedUploads = () => {
    const { uploads, updateUpload } = useStorageStore.getState()
    uploads.filter(({ status }) => status === 'pending' || status === 'uploading').forEach(({ id }) => updateUpload(id, { status: 'error' }))
}

const createProgressWriter = (id: string) => {
    let writtenAt = 0

    return (progress: number) => {
        const now = Date.now()
        if (progress < FULL_PERCENT && now - writtenAt < PROGRESS_INTERVAL_MS) return

        writtenAt = now
        useStorageStore.getState().updateUpload(id, { progress })
    }
}

/**
 * Checks files and sends them to a folder. The queue and its list live outside the screen, so uploads go on while another page is open.
 * When the login has ended, everything that is still waiting fails too, because each file would be refused in the same way.
 */
export const useDriveUpload = (userId: string) => {
    const queryClient = useQueryClient()
    const t = useTranslations()
    const { getMessage, onUnauthorized } = useDriveContext(userId)
    const limits = useQuota(userId).data?.limits

    const refreshDrive = () =>
        [QUERY_KEY.DRIVE.ASSET_LIST(userId, {}), QUERY_KEY.DRIVE.FOLDERS(userId), QUERY_KEY.DRIVE.QUOTA(userId)].forEach(
            (queryKey) => void queryClient.invalidateQueries({ queryKey }),
        )

    const uploadFile = async (id: string, file: File, folderId: string | null) => {
        const { updateUpload } = useStorageStore.getState()
        if (getUploadStatus(id) !== 'pending') return

        updateUpload(id, { status: 'uploading' })
        try {
            await uploadDriveFile({ file, folderId, onProgress: createProgressWriter(id) })
            updateUpload(id, { status: 'done' })
            toast.success(t('uploadSuccess'))
        } catch (error) {
            if (isUnauthorizedError(error)) {
                if (getUploadStatus(id) !== 'uploading') return
                failUnfinishedUploads()
                return onUnauthorized()
            }
            updateUpload(id, { status: 'error' })
            toast.error(getDriveErrorMessage(error, getMessage))
        } finally {
            refreshDrive()
        }
    }

    return (files: readonly File[], folderId: string | null) => {
        const checkedFiles = files.map((file) => ({ id: crypto.randomUUID(), file, issue: limits ? validateBeforeUpload(file, limits) : null }))
        const acceptedFiles = checkedFiles.filter(({ issue }) => issue === null)

        checkedFiles.forEach(({ issue }) => {
            if (issue !== null) toast.error(getMessage(DRIVE_ERROR_MESSAGE_KEY[issue]))
        })
        useStorageStore
            .getState()
            .addUploads(acceptedFiles.map(({ id, file }) => ({ id, fileName: file.name, progress: 0, status: 'pending' as const })))
        uploadQueue.add(
            acceptedFiles.map(
                ({ id, file }) =>
                    () =>
                        uploadFile(id, file, folderId),
            ),
        )
    }
}
