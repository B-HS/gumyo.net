'use client'

import { useQuery } from '@tanstack/react-query'
import { type FC, useState } from 'react'
import { folderTreeQueryOptions } from '@entities/drive/drive.query'
import type { DriveAssetDetail } from '@entities/drive/drive.type'
import { getDriveNameIssue } from '@entities/drive/drive.name'
import { createFolderPickerItems } from '@features/folder-picker/create-folder-picker-items'
import { FolderPicker } from '@features/folder-picker/folder-picker'
import { FolderPickerSkeleton } from '@features/folder-picker/folder-picker-skeleton'
import { DRIVE_NAME_ISSUE_LABEL } from '@features/gumyo/drive-label/drive-label.constant'
import { NameDialog } from '@features/name-dialog/name-dialog'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { LOAD_ERROR_LABELS, ROOT_FOLDER_NAME } from '@shared/gumyo/constants/label'
import { getConsoleErrorMessage, isDoneOrMissing } from '@shared/gumyo/lib/error-message'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { LoadError } from '@shared/ui/load-error'
import type { useAssetChanges } from '@widgets/gumyo/asset-detail/use-asset-changes'

export type AssetDialog = 'rename' | 'move' | 'publish' | 'delete'

type AssetDialogsProps = {
    asset: DriveAssetDetail
    userId: string
    changes: Pick<ReturnType<typeof useAssetChanges>, 'rename' | 'move' | 'changeVisibility' | 'remove'>
    openDialog: AssetDialog | null
    onOpenDialogChange: (dialog: AssetDialog | null) => void
}

const NAME_CONFLICT_MESSAGE = '같은 이름이 이미 있습니다. 다른 이름을 쓰세요.'

const getNameError = (error: unknown) => {
    if (isApiError(error) && error.status === HTTP_STATUS.CONFLICT) return NAME_CONFLICT_MESSAGE
    return getConsoleErrorMessage(error, '이름을 바꾸지 못했습니다.', { VALIDATION_ERROR: DRIVE_NAME_ISSUE_LABEL.invalid })
}

const closeOnSuccess = async (request: Promise<unknown>) => {
    return isDoneOrMissing(request)
}

export const AssetDialogs: FC<AssetDialogsProps> = ({ asset, userId, changes, openDialog, onOpenDialogChange }) => {
    const [nameError, setNameError] = useState<string | undefined>(undefined)

    const { data: folders, isError, isFetching, refetch } = useQuery(folderTreeQueryOptions(userId))

    const createOpenHandler = (dialog: AssetDialog) => (isOpen: boolean) => {
        setNameError(undefined)
        onOpenDialogChange(isOpen ? dialog : null)
    }

    const handleRename = async (name: string) => {
        if (name === asset.originalName) return true

        const issue = getDriveNameIssue(name)
        if (issue !== null) {
            setNameError(DRIVE_NAME_ISSUE_LABEL[issue])
            return false
        }

        try {
            await changes.rename.mutateAsync(name)
            return true
        } catch (error) {
            setNameError(getNameError(error))
            return false
        }
    }

    const handleMove = async (folderId: string | null) => {
        try {
            await changes.move.mutateAsync(folderId)
            return true
        } catch {
            return false
        }
    }

    const renderFolderStatus = () => {
        if (folders) return undefined
        if (!isError) return <FolderPickerSkeleton label='폴더 불러오는 중' />
        return <LoadError {...LOAD_ERROR_LABELS} title='폴더를 불러오지 못했습니다' isRetrying={isFetching} onRetry={() => void refetch()} />
    }

    return (
        <>
            <NameDialog
                open={openDialog === 'rename'}
                title='이름 바꾸기'
                label='파일 이름'
                initialName={asset.originalName}
                error={nameError}
                shouldSelectText
                submitLabel='바꾸기'
                cancelLabel='취소'
                busyLabel='바꾸는 중'
                onSubmit={handleRename}
                onNameChange={() => setNameError(undefined)}
                onOpenChange={createOpenHandler('rename')}
            />
            <FolderPicker
                open={openDialog === 'move'}
                title='옮길 폴더 고르기'
                description={asset.originalName}
                items={createFolderPickerItems(folders ?? [], { rootName: ROOT_FOLDER_NAME, movedItems: [{ kind: 'asset', data: asset }] })}
                status={renderFolderStatus()}
                listLabel='폴더'
                emptyLabel='옮길 폴더가 없습니다.'
                submitLabel='이동'
                cancelLabel='취소'
                busyLabel='옮기는 중'
                onSubmit={handleMove}
                onOpenChange={createOpenHandler('move')}
            />
            <ConfirmDialog
                open={openDialog === 'publish'}
                title='파일을 공개할까요?'
                description={`${asset.originalName} · 주소를 아는 사람은 누구나 볼 수 있습니다.`}
                cancelLabel='취소'
                confirmLabel='공개'
                pendingLabel='공개하는 중'
                isDestructive={false}
                onConfirm={() => closeOnSuccess(changes.changeVisibility.mutateAsync(true))}
                onOpenChange={createOpenHandler('publish')}
            />
            <ConfirmDialog
                open={openDialog === 'delete'}
                title='파일을 삭제할까요?'
                description={`${asset.originalName} · 삭제한 파일은 되돌릴 수 없습니다.`}
                cancelLabel='취소'
                confirmLabel='삭제'
                pendingLabel='삭제하는 중'
                onConfirm={() => closeOnSuccess(changes.remove.mutateAsync())}
                onOpenChange={createOpenHandler('delete')}
            />
        </>
    )
}
