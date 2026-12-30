'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Download, FileWarning, RotateCw, Upload } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { type FC, type SubmitEvent, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useForm, useFormState, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { deleteResumeAction, updateResumeAction } from '@entities/gumyo/resume-document/resume-document.action'
import { resumeQueryOptions } from '@entities/gumyo/resume-document/resume-document.query'
import type { ResumeUpdateInput } from '@entities/gumyo/resume-document/resume-document.schema'
import { type OwnResume, RESUME_ERROR_CODE } from '@entities/japanese-resume/own-resume.schema'
import { EditorLayout } from '@features/gumyo/editor-detail/editor-layout'
import type { JsonIssue } from '@features/gumyo/json-editor/json-issue'
import { RecordActions } from '@features/gumyo/record-detail/record-actions'
import { RESUME_TYPE_LABEL } from '@features/gumyo/resume-label/resume-label.constant'
import { ShownOnSiteBadge } from '@features/gumyo/resume-label/shown-on-site-badge'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { isApiError } from '@shared/api/api-error'
import { SAVE_BAR_LABELS, UNSAVED_CHANGES_LABELS } from '@shared/gumyo/constants/label'
import { useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'
import { formatKstTime } from '@shared/lib/date'
import { downloadBlob } from '@shared/lib/download-blob'
import { formatFileSize } from '@shared/lib/format-file-size'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { FactList } from '@shared/ui/fact-list'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'
import { SaveBar } from '@shared/ui/save-bar'
import { Section } from '@shared/ui/section'
import { Timestamp } from '@shared/ui/timestamp'
import { UnsavedChangesGuard } from '@shared/ui/unsaved-changes-guard'
import { ResumeFields } from '@widgets/gumyo/resume-editor/resume-fields.client'
import {
    checkResumeContent,
    countTextBytes,
    isSameContent,
    readRefusedFields,
    type ResumeBase,
    resumeFormSchema,
    type ResumeFormValues,
    toResumeBase,
    toResumeFormValues,
} from '@widgets/gumyo/resume-editor/resume-form.schema'
import { ResumeJsonPanel } from '@widgets/gumyo/resume-editor/resume-json-panel.client'
import { SiteChangeDialog } from '@widgets/gumyo/resume-editor/site-change-dialog.client'
import { getSaveStatus } from '@shared/ui/get-save-status'

type OwnResumeFormProps = { resume: OwnResume; listHref: string; isSiteOwner: boolean }
type SaveInput = { changes: ResumeUpdateInput; savedBase: Omit<ResumeBase, 'revision'> }
type SaveProblem = 'conflict' | 'failed'

const SAVE_KEY = 's'
const JSON_MIME_TYPE = 'application/json'
const NO_ISSUES: readonly JsonIssue[] = []

const downloadJson = (title: string, json: string) => downloadBlob(new Blob([json], { type: JSON_MIME_TYPE }), `${title}.json`)

const isFormEqual = (first: ResumeFormValues, second: ResumeFormValues) =>
    first.title === second.title && first.isPublic === second.isPublic && first.json === second.json

/**
 * Edits one resume of the visitor. Only what changed is sent, because the hub counts content that arrives as an update.
 * `base` is the version the input started from. A newer `resume` replaces it only while nothing is typed, so an outdated save ends in a conflict.
 */
export const OwnResumeForm: FC<OwnResumeFormProps> = ({ resume, listHref, isSiteOwner }) => {
    const formRef = useRef<HTMLFormElement>(null)
    const conflictRef = useRef<HTMLDivElement>(null)

    const [base, setBase] = useState(() => toResumeBase(resume))
    const [seenResume, setSeenResume] = useState(resume)
    const [refusedIssues, setRefusedIssues] = useState(NO_ISSUES)
    const [problem, setProblem] = useState<SaveProblem | null>(null)
    const [savedTime, setSavedTime] = useState<string>()
    const [waitingInput, setWaitingInput] = useState<SaveInput | null>(null)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)

    const formId = useId()
    const conflictTitleId = useId()
    const router = useRouter()
    const queryClient = useQueryClient()
    const { control, handleSubmit, reset, setError, setFocus } = useForm<ResumeFormValues>({
        resolver: zodResolver(resumeFormSchema),
        mode: 'onChange',
        values: toResumeFormValues(base),
    })
    const [title, isPublic, json] = useWatch({ control, name: ['title', 'isPublic', 'json'] })
    const { errors } = useFormState({ control })

    const { id, type, isShownOnSite } = resume
    const content = checkResumeContent(type, json)
    const isContentChanged = json !== base.json && (!content.isReadable || !isSameContent(content.data, base.data))
    const isDirty = isContentChanged || title.trim() !== base.title.trim() || isPublic !== base.isPublic
    const issues = [...content.issues, ...refusedIssues]
    const isContentBlocked = isContentChanged && issues.length > 0

    const applyBase = (nextBase: ResumeBase) => {
        setBase(nextBase)
        reset(toResumeFormValues(nextBase))
        setRefusedIssues(NO_ISSUES)
        setProblem(null)
    }

    const save = useConsoleMutation({
        mutationFn: async ({ changes }: SaveInput) => unwrapActionResult(await runServerAction(() => updateResumeAction(id, changes))),
        invalidate: [CONSOLE_QUERY_KEY.RESUMES.ALL],
        successMessage: '저장했습니다.',
        onSuccess: ({ revision }, { savedBase }) => {
            applyBase({ ...savedBase, revision })
            setSavedTime(formatKstTime(new Date().toISOString()))
        },
    })
    const reload = useConsoleMutation({
        mutationFn: () => queryClient.fetchQuery({ ...resumeQueryOptions('own', id), staleTime: 0 }),
        successMessage: '최신 내용을 불러왔습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '최신 내용을 불러오지 못했습니다.'),
        onSuccess: (latest) => {
            applyBase(toResumeBase(latest))
            setFocus('title')
        },
    })
    const remove = useConsoleMutation({
        mutationFn: async () => unwrapActionResult(await runServerAction(() => deleteResumeAction(id, type))),
        successMessage: '이력서를 삭제했습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '이력서를 삭제하지 못했습니다.'),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: CONSOLE_QUERY_KEY.RESUMES.ALL, refetchType: 'none' })
            router.replace(listHref)
        },
    })
    const isLocked = save.isPending || reload.isPending || remove.isPending || remove.isSuccess

    if (resume !== seenResume && !isLocked) {
        setSeenResume(resume)
        const isOutdated = resume.revision !== base.revision || resume.title !== base.title || resume.isPublic !== base.isPublic
        if (isOutdated && isFormEqual({ type, title, isPublic, json }, base)) setBase(toResumeBase(resume))
    }

    const handleSaveError = (error: Error) => {
        if (isApiError(error) && error.code === RESUME_ERROR_CODE.CONFLICT) {
            flushSync(() => setProblem('conflict'))
            conflictRef.current?.focus()
            return
        }

        const refused = readRefusedFields(error)
        setRefusedIssues(refused.issues)
        setProblem('failed')
        if (refused.titleError) setError('title', { message: refused.titleError }, { shouldFocus: true })
        toast.error(getConsoleErrorMessage(error, '저장하지 못했습니다.', { VALIDATION_ERROR: '입력을 확인하세요.' }))
    }

    const send = (input: SaveInput) => save.mutate(input, { onError: handleSaveError })

    const submit = (isForced: boolean) =>
        handleSubmit((values) => {
            const input: SaveInput = {
                changes: {
                    type,
                    title: values.title === base.title.trim() ? undefined : values.title,
                    isPublic: values.isPublic === base.isPublic ? undefined : values.isPublic,
                    data: isContentChanged ? content.data : undefined,
                    revision: base.revision,
                    force: isForced || undefined,
                },
                savedBase: { ...values, data: isContentChanged ? content.data : base.data },
            }

            if (isSiteOwner && type === 'web' && !isShownOnSite && isContentChanged) setWaitingInput(input)
            else send(input)
        })()

    const handleSubmitEvent = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!isLocked && isDirty && !isContentBlocked) void submit(false)
    }

    const handleConfirmSiteChange = () => {
        if (waitingInput) send(waitingInput)
    }

    const handleDelete = async () => {
        try {
            await remove.mutateAsync()
            return true
        } catch {
            return false
        }
    }

    const isInvalid = isContentBlocked || Boolean(errors.title)
    const status = getSaveStatus({ isSaving: save.isPending, isDirty, isInvalid, problem: isInvalid ? null : problem, hasSaved: Boolean(savedTime) })

    useKeyboardShortcut([
        {
            key: SAVE_KEY,
            hasModifier: true,
            isAllowedInEditable: true,
            isIgnoredInOverlay: true,
            onTrigger: () => formRef.current?.requestSubmit(),
        },
    ])

    return (
        <EditorLayout
            back={{ href: listHref, label: '이력서 목록' }}
            title={base.title}
            properties={
                <>
                    <Section title='속성' variant='rail' className='bg-sidebar'>
                        <FactList
                            variant='rail'
                            items={[
                                { id: 'type', label: '종류', value: RESUME_TYPE_LABEL[type] },
                                { id: 'site', label: '이력서 사이트', value: isShownOnSite ? <ShownOnSiteBadge /> : '표시 안 함' },
                                { id: 'createdAt', label: '만든 시각', value: <Timestamp value={resume.createdAt} /> },
                                { id: 'updatedAt', label: '내용을 고친 시각', value: <Timestamp value={resume.updatedAt} /> },
                                { id: 'size', label: '크기', value: formatFileSize(countTextBytes(json)), isMono: true },
                            ]}
                        />
                    </Section>
                    <RecordActions
                        title='파일'
                        items={[{ id: 'download', label: 'JSON 내려받기', buttonLabel: '내려받기', onAction: () => downloadJson(title, json) }]}
                    />
                    <RecordActions
                        items={[
                            {
                                id: 'delete',
                                label: '이력서 삭제',
                                buttonLabel: '삭제',
                                isDestructive: true,
                                isDisabled: isLocked,
                                onAction: () => setIsDeleteOpen(true),
                            },
                        ]}
                    />
                </>
            }
            saveBar={
                <SaveBar
                    status={status}
                    labels={SAVE_BAR_LABELS}
                    savedTime={savedTime}
                    formId={formId}
                    hasShortcut
                    isLocked={reload.isPending || remove.isPending || remove.isSuccess}
                    isSaveBlocked={isContentBlocked}
                    onReset={() => applyBase(base)}
                />
            }>
            {problem === 'conflict' ? (
                <div
                    ref={conflictRef}
                    role='group'
                    aria-labelledby={conflictTitleId}
                    tabIndex={-1}
                    className='shrink-0 border-b border-border bg-background p-3.5 outline-none'>
                    <ActionAlert
                        variant='destructive'
                        icon={<FileWarning />}
                        title='다른 곳에서 먼저 고쳤습니다'
                        titleId={conflictTitleId}
                        description='다시 불러오면 지금 입력한 내용이 사라집니다. 덮어쓰면 다른 곳에서 고친 내용이 사라집니다.'
                        actions={
                            <>
                                <BusyButton
                                    type='button'
                                    variant='outline'
                                    icon={<RotateCw aria-hidden='true' />}
                                    isBusy={reload.isPending}
                                    disabled={save.isPending}
                                    onClick={() => reload.mutate()}>
                                    다시 불러오기
                                </BusyButton>
                                <BusyButton
                                    type='button'
                                    variant='destructive'
                                    icon={<Upload aria-hidden='true' />}
                                    isBusy={save.isPending}
                                    disabled={reload.isPending || isContentBlocked || !isDirty}
                                    onClick={() => void submit(true)}>
                                    내 내용으로 덮어쓰기
                                </BusyButton>
                            </>
                        }
                    />
                </div>
            ) : null}
            <form
                ref={formRef}
                id={formId}
                noValidate
                onSubmit={handleSubmitEvent}
                onKeyDown={preventComposingEnter}
                className='flex min-w-0 grow flex-col'>
                <ResumeFields control={control} isLocked={isLocked} />
                <ResumeJsonPanel
                    control={control}
                    issues={issues}
                    droppedPaths={content.droppedPaths}
                    isLocked={isLocked}
                    onEdit={() => setRefusedIssues(NO_ISSUES)}
                />
            </form>
            <SiteChangeDialog open={waitingInput !== null} onOpenChange={() => setWaitingInput(null)} onConfirm={handleConfirmSiteChange} />
            <ConfirmDialog
                open={isDeleteOpen}
                onOpenChange={setIsDeleteOpen}
                title={`'${base.title}' 이력서를 삭제할까요?`}
                description={
                    isShownOnSite
                        ? '이력서 사이트에 표시 중인 이력서입니다. 지우면 사이트의 내용이 바뀌고 되돌릴 수 없습니다.'
                        : '이력서의 내용이 사라지고 되돌릴 수 없습니다.'
                }
                cancelLabel='취소'
                confirmLabel='삭제'
                onConfirm={handleDelete}>
                {isShownOnSite ? (
                    <Button type='button' variant='outline' size='sm' onClick={() => downloadJson(base.title, base.json)}>
                        <Download aria-hidden='true' />
                        JSON 내려받기
                    </Button>
                ) : null}
            </ConfirmDialog>
            <UnsavedChangesGuard isDirty={isDirty && !remove.isSuccess} labels={UNSAVED_CHANGES_LABELS} isHistoryGuarded />
        </EditorLayout>
    )
}
