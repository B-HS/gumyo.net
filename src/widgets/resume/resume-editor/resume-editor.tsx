'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import { useViewer } from '@entities/auth/session.query'
import { webResumeQueryOptions } from '@entities/web-resume/web-resume.api'
import { useGetWebResume, useUpdateWebResume } from '@entities/web-resume/web-resume.query'
import { type WebResumeData, webResumeInputSchema } from '@entities/web-resume/web-resume.type'
import { LEAVE_TEXT } from '@shared/constants/leave-text'
import type { ResumeLang } from '@shared/resume/constants/site'
import { UnsavedChangesGuard } from '@shared/ui/unsaved-changes-guard'
import { ResumeContent } from '@widgets/resume/resume-content/resume-content'
import { ResumeEditControls } from '@widgets/resume/resume-edit-controls/resume-edit-controls'
import { getInvalidFieldNames } from '@widgets/resume/resume-editor/get-invalid-field-names'

type ResumeEditorProps = { lang: ResumeLang; hasProfilePicture?: boolean }

type ResumeEdit = { initial: WebResumeData; draft: WebResumeData; revision: string | undefined; isTyping: boolean }

const LEAVE_LABELS = { ...LEAVE_TEXT.ko, description: '이 화면을 떠나면 고친 내용이 사라집니다.' }

export const ResumeEditor: FC<ResumeEditorProps> = ({ lang, hasProfilePicture }) => {
    const [edit, setEdit] = useState<ResumeEdit | null>(null)

    const queryClient = useQueryClient()
    const { data } = useGetWebResume()
    const isAdmin = useViewer().status === 'admin'
    const updateMutation = useUpdateWebResume()
    const startMutation = useMutation({
        mutationFn: () => queryClient.fetchQuery({ ...webResumeQueryOptions(), staleTime: 0, networkMode: 'always' }),
        networkMode: 'always',
        onSuccess: ({ webResume, revision }) => setEdit({ initial: webResume, draft: webResume, revision, isTyping: false }),
        onError: () => toast.error('최신 이력서를 불러오지 못했습니다'),
    })

    const isEditing = edit !== null
    const isDirty = isEditing && (edit.draft !== edit.initial || edit.isTyping)

    const changeDraft = (change: (draft: WebResumeData) => WebResumeData) => setEdit((prev) => prev && { ...prev, draft: change(prev.draft) })

    const setTyping = (isTyping: boolean) => setEdit((prev) => (prev && prev.isTyping !== isTyping ? { ...prev, isTyping } : prev))

    const handleSave = () => {
        if (!edit) return

        const { error } = webResumeInputSchema.safeParse(edit.draft)
        if (error) {
            toast.error('이메일과 주소를 확인해 주세요', { description: getInvalidFieldNames(error).join(', ') })
            return
        }

        updateMutation.mutate({ webResume: edit.draft, revision: edit.revision }, { onSuccess: () => setEdit(null) })
    }

    return (
        <>
            <div inert={updateMutation.isPending} onInput={() => setTyping(true)} onBlur={() => setTyping(false)}>
                <ResumeContent
                    resume={edit?.draft ?? data.webResume}
                    lang={lang}
                    hasProfilePicture={hasProfilePicture}
                    onChange={isEditing ? changeDraft : undefined}
                />
            </div>
            {isAdmin || isEditing ? (
                <ResumeEditControls
                    isEditing={isEditing}
                    isStarting={startMutation.isPending}
                    isSaving={updateMutation.isPending}
                    onStart={() => startMutation.mutate()}
                    onSave={handleSave}
                    onCancel={() => setEdit(null)}
                />
            ) : null}
            <UnsavedChangesGuard isDirty={isDirty} labels={LEAVE_LABELS} />
        </>
    )
}
