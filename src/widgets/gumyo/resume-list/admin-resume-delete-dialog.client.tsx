'use client'

import { useQueryClient } from '@tanstack/react-query'
import { type FC, useState } from 'react'
import { deleteAnyResumeAction } from '@entities/gumyo/resume-document/resume-document.action'
import type { AnyResumeSummary } from '@entities/gumyo/resume-document/resume-document.schema'
import { RESUME_ERROR_CODE } from '@entities/japanese-resume/own-resume.schema'
import { callServerAction } from '@shared/api/action-result'
import { isApiError, isNotFoundError } from '@shared/api/api-error'
import { useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { ConfirmDialog, type ConfirmDialogProps } from '@shared/ui/confirm-dialog'

type DeletableResume = Pick<AnyResumeSummary, 'id' | 'type' | 'title' | 'userEmail' | 'isShownOnSite'>

type AdminResumeDeleteDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    onCloseAutoFocus?: ConfirmDialogProps['onCloseAutoFocus']
    /** `null` until a resume has been picked. It stays while the dialog closes, so the text does not change on the way out. */
    resume: DeletableResume | null
    onDeleted: () => void
}

const DELETE_ERROR_MESSAGE = { [RESUME_ERROR_CODE.SHOWN_ON_SITE]: '그 사이에 사이트에 표시되었습니다. 다시 확인하세요.' }

/** Asks before the resume of any user is deleted, and once more when the site turns out to show it by now. */
export const AdminResumeDeleteDialog: FC<AdminResumeDeleteDialogProps> = ({ resume, onDeleted, ...dialogProps }) => {
    const [refusedResume, setRefusedResume] = useState<DeletableResume | null>(null)

    const queryClient = useQueryClient()
    const { mutateAsync: remove } = useConsoleMutation({
        mutationFn: ({ id, type, isShownOnSite }: DeletableResume) => callServerAction(() => deleteAnyResumeAction(id, type, isShownOnSite)),
        successMessage: '이력서를 삭제했습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '이력서를 삭제하지 못했습니다.', DELETE_ERROR_MESSAGE),
        onSuccess: onDeleted,
    })
    const isShownOnSite = resume !== null && (resume.isShownOnSite || resume === refusedResume)

    const handleConfirm = async () => {
        if (resume === null) return true

        try {
            await remove({ ...resume, isShownOnSite })
            return true
        } catch (error) {
            const isGone = isNotFoundError(error)
            const isRefused = isApiError(error) && error.code === RESUME_ERROR_CODE.SHOWN_ON_SITE
            if (isRefused) setRefusedResume(resume)
            if (isRefused || isGone) void queryClient.invalidateQueries({ queryKey: CONSOLE_QUERY_KEY.RESUMES.ALL })
            return isGone
        }
    }

    return (
        <ConfirmDialog
            {...dialogProps}
            title={`'${resume?.title ?? ''}' 이력서를 삭제할까요?`}
            description={
                isShownOnSite
                    ? '사이트에 표시 중인 이력서입니다. 지우면 이력서 사이트의 내용이 바뀝니다. 되돌릴 수 없습니다.'
                    : `${resume?.userEmail ?? '사용자'}의 이력서입니다. 내용이 사라지고 되돌릴 수 없습니다.`
            }
            cancelLabel='취소'
            confirmLabel='삭제'
            onConfirm={handleConfirm}
        />
    )
}
