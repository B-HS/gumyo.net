'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { type FC, useState } from 'react'
import { deleteAnyResumeAction } from '@entities/gumyo/resume-document/resume-document.action'
import { resumeQueryOptions } from '@entities/gumyo/resume-document/resume-document.query'
import { RESUME_ERROR_CODE } from '@entities/gumyo/resume-document/resume-document.schema'
import { PageFrame } from '@features/app-shell/page-frame'
import { EditorLayout } from '@features/gumyo/editor-detail/editor-layout'
import { JsonEditor } from '@features/gumyo/json-editor/json-editor.client'
import { RecordActions } from '@features/gumyo/record-detail/record-actions'
import { RecordMissing } from '@features/gumyo/record-detail/record-missing'
import { RESUME_TYPE_LABEL } from '@features/gumyo/resume-label/resume-label.constant'
import { ShownOnSiteBadge } from '@features/gumyo/resume-label/shown-on-site-badge'
import { RESUME_COLUMN } from '@features/gumyo/resume-table/resume-columns'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { isApiError } from '@shared/api/api-error'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { getConsoleErrorMessage, isMissing } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { BarButton } from '@shared/ui/bar-button'
import { BottomBar } from '@shared/ui/bottom-bar'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { FactList } from '@shared/ui/fact-list'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { Section } from '@shared/ui/section'
import { Timestamp } from '@shared/ui/timestamp'
import { maskResumeData } from '@widgets/gumyo/resume-editor/mask-resume-data'
import { ResumeVisibilitySwitch } from '@widgets/gumyo/resume-list/resume-visibility-switch.client'

type AdminResumeViewerProps = {
    /** `null` when the address holds no number. */
    resumeId: number | null
    listHref: string
    /** Whether the viewer has `resume:write`. */
    canWrite: boolean
    /** Whether the viewer has `resume:delete`. */
    canDelete: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const NO_RESUME_ID = 0
const SKELETON_ROW_COUNT = 12
const JSON_INDENT = 4
const DELETE_ERROR_MESSAGE = { [RESUME_ERROR_CODE.SHOWN_ON_SITE]: '그 사이에 사이트에 표시되었습니다. 다시 확인하세요.' }

const formatJson = (data: unknown) => JSON.stringify(data, null, JSON_INDENT) ?? ''

const getMaskStatus = (hasPersonalData: boolean, isRevealed: boolean) => {
    if (!hasPersonalData) return '가린 항목이 없습니다'
    return isRevealed ? '개인정보가 보입니다' : '개인정보를 가렸습니다'
}

/** Shows the resume of any user without changing its content. Personal details stay out of the page text until the viewer asks for them. */
export const AdminResumeViewer: FC<AdminResumeViewerProps> = ({ resumeId, listHref, canWrite, canDelete, canOpenUsers }) => {
    const [revealedId, setRevealedId] = useState<number | null>(null)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)
    const [isRefusedAsShown, setIsRefusedAsShown] = useState(false)

    const router = useRouter()
    const queryClient = useQueryClient()
    const {
        data: resume,
        error,
        isFetching,
        refetch,
    } = useQuery({ ...resumeQueryOptions('all', resumeId ?? NO_RESUME_ID), enabled: resumeId !== null })
    const { mutateAsync: remove, isPending: isRemoving } = useConsoleMutation({
        mutationFn: async ({ id, type, isForced }: { id: number; type: Parameters<typeof deleteAnyResumeAction>[1]; isForced: boolean }) =>
            unwrapActionResult(await runServerAction(() => deleteAnyResumeAction(id, type, isForced))),
        successMessage: '이력서를 삭제했습니다.',
        toErrorMessage: (cause) => getConsoleErrorMessage(cause, '이력서를 삭제하지 못했습니다.', DELETE_ERROR_MESSAGE),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: CONSOLE_QUERY_KEY.RESUMES.ALL, refetchType: 'none' })
            router.replace(listHref)
        },
    })

    const isGone = resumeId === null || isMissing(error)

    if (isGone || !resume) {
        const renderNotice = () => {
            if (isGone) return <RecordMissing title='이력서를 찾을 수 없습니다' listHref={listHref} listLabel='이력서 목록' headingTag='h2' />
            if (error)
                return (
                    <LoadError
                        {...LOAD_ERROR_LABELS}
                        title='이력서를 불러오지 못했습니다'
                        variant='page'
                        isRetrying={isFetching}
                        onRetry={() => void refetch()}
                    />
                )
            return <ListSkeleton label='불러오는 중' count={SKELETON_ROW_COUNT} />
        }

        return (
            <PageFrame back={{ href: listHref, label: '이력서 목록' }} title='이력서'>
                {renderNotice()}
            </PageFrame>
        )
    }

    const { id, type, title, userId, userEmail } = resume
    const isShownOnSite = resume.isShownOnSite || isRefusedAsShown
    const isRevealed = revealedId === id
    const fullJson = formatJson(resume.data)
    const maskedJson = formatJson(maskResumeData(type, resume.data))
    const hasPersonalData = maskedJson !== fullJson

    const handleAskDelete = () => {
        setIsRefusedAsShown(false)
        setIsDeleteOpen(true)
    }

    const handleDelete = async () => {
        try {
            await remove({ id, type, isForced: isShownOnSite })
            return true
        } catch (cause) {
            const isRefused = isApiError(cause) && cause.code === RESUME_ERROR_CODE.SHOWN_ON_SITE
            if (isRefused) setIsRefusedAsShown(true)
            if (isRefused || isMissing(cause)) void queryClient.invalidateQueries({ queryKey: CONSOLE_QUERY_KEY.RESUMES.ALL })
            return isMissing(cause)
        }
    }

    return (
        <EditorLayout
            back={{ href: listHref, label: '이력서 목록' }}
            title={title}
            properties={
                <>
                    <Section title='속성' variant='rail' className='bg-sidebar'>
                        <FactList
                            variant='rail'
                            items={[
                                {
                                    id: 'user',
                                    label: '사용자',
                                    value: (
                                        <div className='flex justify-end'>
                                            <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />
                                        </div>
                                    ),
                                },
                                { id: 'type', label: '종류', value: RESUME_TYPE_LABEL[type] },
                                {
                                    id: 'visibility',
                                    label: '공개',
                                    value: canWrite ? <ResumeVisibilitySwitch resume={resume} /> : RESUME_COLUMN.visibility.render(resume),
                                    isControl: true,
                                },
                                { id: 'site', label: '이력서 사이트', value: resume.isShownOnSite ? <ShownOnSiteBadge /> : '표시 안 함' },
                                { id: 'createdAt', label: '만든 시각', value: <Timestamp value={resume.createdAt} /> },
                                { id: 'updatedAt', label: '내용을 고친 시각', value: <Timestamp value={resume.updatedAt} /> },
                            ]}
                        />
                    </Section>
                    {canDelete ? (
                        <RecordActions
                            items={[
                                {
                                    id: 'delete',
                                    label: '이력서 삭제',
                                    buttonLabel: '삭제',
                                    isDestructive: true,
                                    isDisabled: isRemoving,
                                    onAction: handleAskDelete,
                                },
                            ]}
                        />
                    ) : null}
                </>
            }
            saveBar={
                <BottomBar
                    className='max-md:sticky max-md:bottom-0'
                    status={
                        <span role='status' className='text-2xs text-muted-foreground'>
                            {getMaskStatus(hasPersonalData, isRevealed)}
                        </span>
                    }
                    actions={
                        hasPersonalData ? (
                            <BarButton
                                label={isRevealed ? '개인정보 가리기' : '개인정보 보기'}
                                onClick={() => setRevealedId(isRevealed ? null : id)}
                            />
                        ) : undefined
                    }
                />
            }>
            <JsonEditor value={isRevealed ? fullJson : maskedJson} isReadOnly />
            <ConfirmDialog
                open={isDeleteOpen}
                onOpenChange={setIsDeleteOpen}
                title={`'${title}' 이력서를 삭제할까요?`}
                description={
                    isShownOnSite
                        ? '사이트에 표시 중인 이력서입니다. 지우면 이력서 사이트의 내용이 바뀝니다. 되돌릴 수 없습니다.'
                        : `${userEmail}의 이력서입니다. 내용이 사라지고 되돌릴 수 없습니다.`
                }
                cancelLabel='취소'
                confirmLabel='삭제'
                onConfirm={handleDelete}
            />
        </EditorLayout>
    )
}
