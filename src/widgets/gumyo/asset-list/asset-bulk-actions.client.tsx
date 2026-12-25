'use client'

import { useQuery } from '@tanstack/react-query'
import { ChevronDown, FolderInput, Globe, Lock, Trash2 } from 'lucide-react'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import { deleteDriveItems, moveDriveItems, setDriveVisibility } from '@entities/drive/drive.api'
import { folderTreeQueryOptions } from '@entities/drive/drive.query'
import type { DriveAsset, DriveOutcome } from '@entities/drive/drive.type'
import { createFolderPickerItems } from '@features/folder-picker/create-folder-picker-items'
import { FolderPicker } from '@features/folder-picker/folder-picker'
import { FolderPickerSkeleton } from '@features/folder-picker/folder-picker-skeleton'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { formatFileSize } from '@shared/lib/format-file-size'
import { QUERY_KEY } from '@shared/query/query-key'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'
import { LoadError } from '@shared/ui/load-error'
import { BULK_REASON_BY_CODE, getBulkFailureText } from '@widgets/gumyo/asset-list/bulk-failure-text'

export type AssetBulkActionsProps = {
    userId: string
    rootFolderName: string
    /** Chosen files. One request takes up to `DRIVE_ITEMS_LIMIT`, which is more than a page of the list has. */
    assets: readonly DriveAsset[]
    /** Receives the files that could not be changed, which stay chosen. */
    onDone: (failedIds: readonly string[]) => void
}

type BulkText = { done: string; doneBefore: string; failed: string }
type BulkRequest = { assets: readonly DriveAsset[]; text: BulkText; send: (assetIds: number[]) => Promise<DriveOutcome> }
type BulkDialog = 'move' | 'publish' | 'delete'

const FAILURE_TOAST_MS = 10_000
const BULK_TEXT = {
    move: { done: '옮겼습니다.', doneBefore: '옮겼고', failed: '옮기지 못했습니다.' },
    publish: { done: '공개로 바꿨습니다.', doneBefore: '공개로 바꿨고', failed: '공개로 바꾸지 못했습니다.' },
    hide: { done: '비공개로 바꿨습니다.', doneBefore: '비공개로 바꿨고', failed: '비공개로 바꾸지 못했습니다.' },
    delete: { done: '삭제했습니다.', doneBefore: '삭제했고', failed: '삭제하지 못했습니다.' },
} as const satisfies Record<string, BulkText>

const getTargetName = ([first, ...others]: readonly DriveAsset[]) =>
    others.length === 0 ? `'${first?.originalName ?? ''}' 파일` : `'${first.originalName}' 외 ${formatCount(others.length)}개 파일`

const showOutcome = ({ done, failed }: DriveOutcome, { assets, text }: BulkRequest) => {
    if (failed.length === 0) {
        toast.success(`${formatCount(done.length)}개를 ${text.done}`)
        return
    }

    const doneText = done.length > 0 ? `${formatCount(done.length)}개를 ${text.doneBefore} ` : ''
    toast.error(`${doneText}${formatCount(failed.length)}개는 ${text.failed}`, {
        description: getBulkFailureText(failed, assets),
        duration: FAILURE_TOAST_MS,
    })
}

/** Moves, publishes, hides or deletes the chosen files at once. */
export const AssetBulkActions: FC<AssetBulkActionsProps> = ({ userId, rootFolderName, assets, onDone }) => {
    const [targets, setTargets] = useState<readonly DriveAsset[]>([])
    const [openDialog, setOpenDialog] = useState<BulkDialog | null>(null)

    const { data: folders, isLoadingError, refetch } = useQuery(folderTreeQueryOptions(userId))
    const { mutateAsync, isPending } = useConsoleMutation<BulkRequest, DriveOutcome>({
        mutationFn: ({ assets: requested, send }) => send(requested.map(({ id }) => id)),
        toErrorMessage: (error) => getConsoleErrorMessage(error, '파일을 바꾸지 못했습니다.', BULK_REASON_BY_CODE),
        invalidate: [QUERY_KEY.DRIVE.USER(userId)],
        onSuccess: (outcome, request) => {
            showOutcome(outcome, request)
            onDone(outcome.failed.map(({ id }) => id.toString()))
        },
    })

    const isInactive = assets.length === 0 || isPending
    const targetName = getTargetName(targets)

    const change = async (request: BulkRequest) => {
        try {
            await mutateAsync(request)
            return true
        } catch {
            return false
        }
    }

    const handleAsk = (dialog: BulkDialog) => {
        setTargets(assets)
        setOpenDialog(dialog)
    }

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen) setOpenDialog(null)
    }

    const handleMove = (targetFolderId: string | null) =>
        change({ assets: targets, text: BULK_TEXT.move, send: (assetIds) => moveDriveItems({ assetIds, folderIds: [], targetFolderId }) })

    const handlePublish = () =>
        change({ assets: targets, text: BULK_TEXT.publish, send: (assetIds) => setDriveVisibility({ assetIds, isPublic: true }) })

    const handleHide = () => change({ assets, text: BULK_TEXT.hide, send: (assetIds) => setDriveVisibility({ assetIds, isPublic: false }) })

    const handleDelete = () => change({ assets: targets, text: BULK_TEXT.delete, send: (assetIds) => deleteDriveItems({ assetIds, folderIds: [] }) })

    const getFolderStatus = () => {
        if (folders !== undefined) return undefined
        if (isLoadingError) return <LoadError {...LOAD_ERROR_LABELS} title='폴더를 불러오지 못했습니다' onRetry={() => refetch()} />
        return <FolderPickerSkeleton label='폴더를 불러오는 중' />
    }

    const items: readonly ActionMenuItem[] = [
        { key: 'move', label: '이동', icon: <FolderInput />, isDisabled: isInactive, onSelect: () => handleAsk('move') },
        {
            key: 'publish',
            label: '공개로 바꾸기',
            icon: <Globe />,
            isDisabled: isInactive || assets.every(({ isPublic }) => isPublic),
            onSelect: () => handleAsk('publish'),
        },
        {
            key: 'hide',
            label: '비공개로 바꾸기',
            icon: <Lock />,
            isDisabled: isInactive || assets.every(({ isPublic }) => !isPublic),
            onSelect: handleHide,
        },
        { key: 'delete', label: '삭제', icon: <Trash2 />, isDestructive: true, isDisabled: isInactive, onSelect: () => handleAsk('delete') },
    ]

    return (
        <>
            <ActionMenu
                items={items}
                trigger={
                    <BarButton
                        label={assets.length === 0 ? '선택 작업' : `${formatCount(assets.length)}개 선택`}
                        trailing={<ChevronDown />}
                        hasSelection={assets.length > 0}
                        isBusy={isPending}
                        isBlocked={assets.length === 0}
                    />
                }
            />
            <FolderPicker
                open={openDialog === 'move'}
                title='폴더로 이동'
                description={`${targetName}을 옮길 폴더를 고르세요.`}
                items={createFolderPickerItems(folders ?? [], {
                    rootName: rootFolderName,
                    movedItems: targets.map((data) => ({ kind: 'asset', data })),
                })}
                status={getFolderStatus()}
                listLabel='폴더'
                emptyLabel='옮길 수 있는 폴더가 없습니다.'
                submitLabel='이동'
                cancelLabel='취소'
                busyLabel='옮기는 중'
                onSubmit={handleMove}
                onOpenChange={handleOpenChange}
            />
            <ConfirmDialog
                open={openDialog === 'publish'}
                onOpenChange={handleOpenChange}
                title={`${targetName}을 공개할까요?`}
                description='주소를 아는 사람은 누구나 볼 수 있습니다.'
                cancelLabel='취소'
                confirmLabel='공개로 바꾸기'
                pendingLabel='바꾸는 중'
                isDestructive={false}
                onConfirm={handlePublish}
            />
            <ConfirmDialog
                open={openDialog === 'delete'}
                onOpenChange={handleOpenChange}
                title={`${targetName}을 삭제할까요?`}
                description={`모두 ${formatFileSize(targets.reduce((sum, { sizeBytes }) => sum + sizeBytes, 0))}입니다. 공개한 주소도 열리지 않게 되고 되돌릴 수 없습니다.`}
                cancelLabel='취소'
                confirmLabel='삭제'
                pendingLabel='삭제 중'
                onConfirm={handleDelete}
            />
        </>
    )
}
