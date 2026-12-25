'use client'

import { type FC, useState } from 'react'
import { Switch } from '@sharpening/core/components/switch'
import { setResumeVisibilityAction } from '@entities/gumyo/resume-document/resume-document.action'
import type { AnyResumeSummary } from '@entities/gumyo/resume-document/resume-document.schema'
import { RESUME_VISIBILITY_LABEL } from '@features/gumyo/resume-label/resume-visibility-label.constant'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

type ResumeVisibilitySwitchProps = { resume: AnyResumeSummary }

const getLabel = (isPublic: boolean) => (isPublic ? RESUME_VISIBILITY_LABEL.PUBLIC : RESUME_VISIBILITY_LABEL.PRIVATE)

/** Sends the wanted value, not a flip, and locks only its own row meanwhile. For the resume on the site it first tells that the site goes on showing it. */
export const ResumeVisibilitySwitch: FC<ResumeVisibilitySwitchProps> = ({ resume: { id, title, isPublic, isShownOnSite } }) => {
    const [isConfirmOpen, setIsConfirmOpen] = useState(false)

    const { mutate, isPending, variables } = useConsoleMutation({
        mutationFn: async (nextIsPublic: boolean) => unwrapActionResult(await runServerAction(() => setResumeVisibilityAction(id, nextIsPublic))),
        invalidate: [CONSOLE_QUERY_KEY.RESUMES.ALL],
        successMessage: (resume) => `${getLabel(resume.isPublic)}로 바꿨습니다.`,
        toErrorMessage: (error) => getConsoleErrorMessage(error, '공개 여부를 바꾸지 못했습니다.'),
    })

    const nextLabel = getLabel(!isPublic)

    const handleChange = (nextIsPublic: boolean) => {
        if (isPending) return
        if (isShownOnSite) setIsConfirmOpen(true)
        else mutate(nextIsPublic)
    }

    return (
        <>
            <Switch
                aria-label={`${title} 공개`}
                aria-busy={isPending || undefined}
                aria-disabled={isPending || undefined}
                checked={isPending ? variables : isPublic}
                onCheckedChange={handleChange}
                className='align-middle aria-disabled:cursor-progress aria-disabled:opacity-40'
            />
            <ConfirmDialog
                open={isConfirmOpen}
                onOpenChange={setIsConfirmOpen}
                title={`'${title}' 이력서를 ${nextLabel}로 바꿀까요?`}
                description='사이트에 표시 중인 이력서입니다. 공개 여부를 바꿔도 사이트에는 계속 나옵니다.'
                cancelLabel='취소'
                confirmLabel={`${nextLabel}로 바꾸기`}
                isDestructive={false}
                onConfirm={() => mutate(!isPublic)}
            />
        </>
    )
}
