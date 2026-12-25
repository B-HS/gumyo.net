'use client'

import { useQueryClient } from '@tanstack/react-query'
import { type FC, useState } from 'react'
import { createFolder, deleteFolder, updateFolder } from '@entities/drive/drive.api'
import { sumFolderContents } from '@entities/drive/drive.folder'
import type { DriveFolderContent, DriveFolderUpdateInput } from '@entities/drive/drive.type'
import { createFolderPickerItems } from '@features/folder-picker/create-folder-picker-items'
import { FolderPicker } from '@features/folder-picker/folder-picker'
import { NameDialog } from '@features/name-dialog/name-dialog'
import { useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { getConsoleErrorMessage, isMissing } from '@shared/gumyo/lib/error-message'
import { formatFileSize } from '@shared/lib/format-file-size'
import { QUERY_KEY } from '@shared/query/query-key'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'

export type FolderAction = { kind: 'create' } | { kind: 'rename' | 'move' | 'delete'; folder: DriveFolderContent }

type FolderActionsProps = {
    userId: string
    /** Every folder of the visitor. */
    folders: readonly DriveFolderContent[]
    /** Folder that is open now. A new folder goes into it. `null` is the top level. */
    parentId: string | null
    rootName: string
    action: FolderAction
    open: boolean
    onOpenChange: (open: boolean) => void
    /** Places the focus after a move or a deletion, whose row is gone. */
    onRemovedCloseAutoFocus: (event: Event) => void
}

const NAME_MAX_LENGTH = 255
const PARENT_DIRECTORY_NAME = '..'
const INVALID_NAME_MESSAGE = '쓸 수 없는 이름입니다.'
const FOLDER_ERROR_MESSAGE = {
    DRIVE_FOLDER_NAME_DUPLICATE: '같은 이름의 폴더가 이미 있습니다.',
    DRIVE_FOLDER_CIRCULAR_REF: '자기 자신이나 그 안의 폴더로는 옮길 수 없습니다.',
    DRIVE_FOLDER_NOT_FOUND: '이미 없는 폴더입니다.',
    VALIDATION_ERROR: INVALID_NAME_MESSAGE,
} as const

const getNameIssue = (name: string) => {
    if (name === PARENT_DIRECTORY_NAME) return INVALID_NAME_MESSAGE
    return [...name].length > NAME_MAX_LENGTH ? `${NAME_MAX_LENGTH}자까지 쓸 수 있습니다.` : undefined
}

/** The dialog of one action on a folder. Mount it with a new `key` for every action, so that no earlier error is left. */
export const FolderActions: FC<FolderActionsProps> = ({
    userId,
    folders,
    parentId,
    rootName,
    action,
    open,
    onOpenChange,
    onRemovedCloseAutoFocus,
}) => {
    const [nameError, setNameError] = useState<string>()

    const queryClient = useQueryClient()
    const { mutateAsync: create } = useConsoleMutation({
        mutationFn: createFolder,
        successMessage: '폴더를 만들었습니다.',
        invalidate: [QUERY_KEY.DRIVE.FOLDERS(userId)],
    })
    const { mutateAsync: rename } = useConsoleMutation({
        mutationFn: ({ folderId, name }: { folderId: string } & Required<Pick<DriveFolderUpdateInput, 'name'>>) => updateFolder(folderId, { name }),
        successMessage: '폴더의 이름을 바꿨습니다.',
        invalidate: [QUERY_KEY.DRIVE.USER(userId)],
    })
    const { mutateAsync: move } = useConsoleMutation({
        mutationFn: ({ folderId, targetId }: { folderId: string; targetId: string | null }) => updateFolder(folderId, { parentId: targetId }),
        successMessage: '폴더를 옮겼습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '폴더를 옮기지 못했습니다.', FOLDER_ERROR_MESSAGE),
        invalidate: [QUERY_KEY.DRIVE.USER(userId)],
    })
    const { mutateAsync: remove } = useConsoleMutation({
        mutationFn: deleteFolder,
        successMessage: '폴더를 삭제했습니다.',
        toErrorMessage: (error) =>
            getConsoleErrorMessage(error, '폴더를 모두 삭제하지 못했습니다. 일부 파일은 이미 지워졌을 수 있습니다.', FOLDER_ERROR_MESSAGE),
        invalidate: [QUERY_KEY.DRIVE.USER(userId)],
    })

    if (action.kind === 'create' || action.kind === 'rename') {
        const folder = action.kind === 'rename' ? action.folder : undefined
        const submitLabel = folder ? '이름 바꾸기' : '만들기'

        const handleSubmit = async (name: string) => {
            if (name === folder?.name) return true

            const issue = getNameIssue(name)
            if (issue !== undefined) {
                setNameError(issue)
                return false
            }

            try {
                await (folder ? rename({ folderId: folder.id, name }) : create({ name, parentId }))
                return true
            } catch (error) {
                setNameError(getConsoleErrorMessage(error, folder ? '이름을 바꾸지 못했습니다.' : '폴더를 만들지 못했습니다.', FOLDER_ERROR_MESSAGE))
                return false
            }
        }

        return (
            <NameDialog
                open={open}
                title={folder ? '폴더 이름 바꾸기' : '새 폴더'}
                label='이름'
                initialName={folder?.name}
                shouldSelectText={folder !== undefined}
                error={nameError}
                submitLabel={submitLabel}
                cancelLabel='취소'
                onSubmit={handleSubmit}
                onNameChange={() => setNameError(undefined)}
                onOpenChange={onOpenChange}
            />
        )
    }

    const { folder } = action

    if (action.kind === 'move') {
        const handleMove = async (targetId: string | null) => {
            try {
                await move({ folderId: folder.id, targetId })
                return true
            } catch {
                return false
            }
        }

        return (
            <FolderPicker
                open={open}
                title={`'${folder.name}' 폴더 이동`}
                items={createFolderPickerItems(folders, { rootName, movedItems: [{ kind: 'folder', data: folder }] })}
                listLabel='옮길 폴더'
                emptyLabel='폴더가 없습니다.'
                submitLabel='이동'
                cancelLabel='취소'
                onSubmit={handleMove}
                onOpenChange={onOpenChange}
                onCloseAutoFocus={onRemovedCloseAutoFocus}
            />
        )
    }

    const { folderCount, assetCount, sizeBytes } = sumFolderContents(folders, [folder.id])
    const descendantCount = Math.max(folderCount - 1, 0)

    const handleDelete = async () => {
        try {
            await remove(folder.id)
            return true
        } catch (error) {
            if (isMissing(error)) return true
            await queryClient.invalidateQueries({ queryKey: QUERY_KEY.DRIVE.USER(userId) })
            return false
        }
    }

    return (
        <ConfirmDialog
            open={open}
            title={`'${folder.name}' 폴더를 삭제할까요?`}
            description={`하위 폴더 ${formatCount(descendantCount)}개와 파일 ${formatCount(assetCount)}개(${formatFileSize(sizeBytes)})가 함께 지워지고 되돌릴 수 없습니다.`}
            cancelLabel='취소'
            confirmLabel='삭제'
            onConfirm={handleDelete}
            onOpenChange={onOpenChange}
            onCloseAutoFocus={onRemovedCloseAutoFocus}
        />
    )
}
