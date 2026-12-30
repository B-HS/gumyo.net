'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { type FC, type SubmitEvent, useId, useRef, useState } from 'react'
import { useForm, useFormState, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { createEmptyResumeContent } from '@entities/gumyo/resume-document/resume-content.schema'
import { createResumeAction } from '@entities/gumyo/resume-document/resume-document.action'
import { resumeListQueryOptions, resumeQueryOptions } from '@entities/gumyo/resume-document/resume-document.query'
import type { ResumeCreateInput } from '@entities/gumyo/resume-document/resume-document.schema'
import { RESUME_TYPES, type ResumeType } from '@entities/japanese-resume/own-resume.schema'
import { EditorLayout } from '@features/gumyo/editor-detail/editor-layout'
import type { JsonIssue } from '@features/gumyo/json-editor/json-issue'
import { RESUME_TYPE_LABEL } from '@features/gumyo/resume-label/resume-label.constant'
import { OptionCombobox } from '@features/option-combobox/option-combobox'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { SAVE_BAR_LABELS, UNSAVED_CHANGES_LABELS } from '@shared/gumyo/constants/label'
import { useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { useDebounce } from '@shared/hooks/use-debounce'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { FormField } from '@shared/ui/form-field'
import { OptionSelect } from '@shared/ui/option-select'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'
import { SaveBar } from '@shared/ui/save-bar'
import { UnsavedChangesGuard } from '@shared/ui/unsaved-changes-guard'
import { ResumeFields } from '@widgets/gumyo/resume-editor/resume-fields.client'
import {
    checkResumeContent,
    formatResumeContent,
    readRefusedFields,
    resumeFormSchema,
    type ResumeFormValues,
} from '@widgets/gumyo/resume-editor/resume-form.schema'
import { ResumeJsonPanel } from '@widgets/gumyo/resume-editor/resume-json-panel.client'
import { SiteChangeDialog } from '@widgets/gumyo/resume-editor/site-change-dialog.client'
import { getSaveStatus } from '@shared/ui/get-save-status'

type ResumeCreateProps = {
    listHref: string
    /** Whether the site shows the web resumes of this user. */
    isSiteOwner: boolean
}
/** Where the content comes from: the empty content of a type, or a stored resume. */
type ContentSource = { type: ResumeType } | { resumeId: number }

const RESUME_PATH = '/manage/resume'
const SAVE_KEY = 's'
const COPY_LIST_LIMIT = 50
const SEARCH_DELAY_MS = 300
const FIRST_TYPE = RESUME_TYPES[0]
const NO_ISSUES: readonly JsonIssue[] = []
const TYPE_OPTIONS = RESUME_TYPES.map((value) => ({ value, label: RESUME_TYPE_LABEL[value] }))
const COPY_LABELS = { search: '이력서 검색', searchPlaceholder: '제목으로 찾기', list: '내 이력서', empty: '같은 종류의 이력서가 없습니다.' } as const

const createEmptyJson = (type: ResumeType) => formatResumeContent(createEmptyResumeContent(type))

export const ResumeCreate: FC<ResumeCreateProps> = ({ listHref, isSiteOwner }) => {
    const formRef = useRef<HTMLFormElement>(null)

    const [startJson, setStartJson] = useState(() => createEmptyJson(FIRST_TYPE))
    const [waitingSource, setWaitingSource] = useState<ContentSource | null>(null)
    const [waitingInput, setWaitingInput] = useState<ResumeCreateInput | null>(null)
    const [refusedIssues, setRefusedIssues] = useState(NO_ISSUES)
    const [hasFailed, setHasFailed] = useState(false)
    const [search, setSearch] = useState('')

    const formId = useId()
    const typeId = useId()
    const copyId = useId()
    const router = useRouter()
    const queryClient = useQueryClient()
    const { control, handleSubmit, setError, setValue } = useForm<ResumeFormValues>({
        resolver: zodResolver(resumeFormSchema),
        defaultValues: { type: FIRST_TYPE, title: '', isPublic: false, json: startJson },
    })
    const [type, title, isPublic, json] = useWatch({ control, name: ['type', 'title', 'isPublic', 'json'] })
    const { errors } = useFormState({ control })
    const keyword = useDebounce(search.trim(), SEARCH_DELAY_MS)
    const resumes = useQuery({
        ...resumeListQueryOptions('own', { q: keyword || undefined, type, page: 1, limit: COPY_LIST_LIMIT }),
        placeholderData: keepPreviousData,
    })

    const content = checkResumeContent(type, json)
    const issues = [...content.issues, ...refusedIssues]
    const isDirty = title !== '' || isPublic || json !== createEmptyJson(type)
    const copyOptions = resumes.data?.data.filter((resume) => resume.type === type) ?? []

    const fillContent = (nextJson: string) => {
        setValue('json', nextJson)
        setStartJson(nextJson)
        setRefusedIssues(NO_ISSUES)
    }

    const copy = useConsoleMutation({
        mutationFn: (resumeId: number) => queryClient.fetchQuery({ ...resumeQueryOptions('own', resumeId), staleTime: 0 }),
        toErrorMessage: (error) => getConsoleErrorMessage(error, '이력서를 불러오지 못했습니다.'),
        onSuccess: ({ data }) => fillContent(formatResumeContent(data)),
    })
    const create = useConsoleMutation({
        mutationFn: async (input: ResumeCreateInput) => unwrapActionResult(await runServerAction(() => createResumeAction(input))),
        successMessage: '이력서를 만들었습니다.',
        onSuccess: ({ id }) => {
            void queryClient.invalidateQueries({ queryKey: CONSOLE_QUERY_KEY.RESUMES.ALL, refetchType: 'none' })
            router.replace(`${RESUME_PATH}/${id}`)
        },
    })
    const isCreating = create.isPending || create.isSuccess
    const isLocked = isCreating || copy.isPending

    const applySource = (source: ContentSource) => {
        if ('resumeId' in source) {
            copy.mutate(source.resumeId)
            return
        }

        setValue('type', source.type)
        fillContent(createEmptyJson(source.type))
    }

    const chooseSource = (source: ContentSource) => {
        if (json === startJson) applySource(source)
        else setWaitingSource(source)
    }

    const handleCreateError = (error: Error) => {
        const refused = readRefusedFields(error)
        setRefusedIssues(refused.issues)
        setHasFailed(true)
        if (refused.titleError) setError('title', { message: refused.titleError }, { shouldFocus: true })
        toast.error(getConsoleErrorMessage(error, '이력서를 만들지 못했습니다.', { VALIDATION_ERROR: '입력을 확인하세요.' }))
    }

    const send = (input: ResumeCreateInput) => create.mutate(input, { onError: handleCreateError })

    const handleValidSubmit = (values: ResumeFormValues) => {
        const input: ResumeCreateInput = { type: values.type, title: values.title, isPublic: values.isPublic, data: content.data }
        if (isSiteOwner && values.type === 'web') setWaitingInput(input)
        else send(input)
    }

    const handleSubmitEvent = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!isLocked && isDirty && issues.length === 0) void handleSubmit(handleValidSubmit)()
    }

    const status = getSaveStatus({
        isSaving: isCreating,
        isDirty,
        isInvalid: issues.length > 0 || Boolean(errors.title),
        problem: hasFailed ? 'failed' : null,
        hasSaved: false,
    })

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
            title='새 이력서'
            saveBar={
                <SaveBar
                    status={status}
                    labels={SAVE_BAR_LABELS}
                    formId={formId}
                    hasShortcut
                    isLocked={copy.isPending}
                    isSaveBlocked={issues.length > 0}
                />
            }>
            <form
                ref={formRef}
                id={formId}
                noValidate
                onSubmit={handleSubmitEvent}
                onKeyDown={preventComposingEnter}
                className='flex min-w-0 grow flex-col'>
                <ResumeFields
                    control={control}
                    isLocked={isLocked}
                    lead={
                        <div className='grid gap-4 @lg:grid-cols-2'>
                            <FormField label='종류' htmlFor={typeId}>
                                <OptionSelect
                                    id={typeId}
                                    options={TYPE_OPTIONS}
                                    value={type}
                                    disabled={isLocked}
                                    onValueChange={(nextType) => chooseSource({ type: nextType })}
                                />
                            </FormField>
                            <FormField label='내 이력서에서 복사' htmlFor={copyId}>
                                <OptionCombobox
                                    id={copyId}
                                    label='내 이력서에서 복사'
                                    options={copyOptions.map((resume) => ({ value: String(resume.id), label: resume.title }))}
                                    value={null}
                                    placeholder={copy.isPending ? '불러오는 중' : '같은 종류의 이력서'}
                                    labels={{ ...COPY_LABELS, empty: resumes.isError ? '목록을 불러오지 못했습니다.' : COPY_LABELS.empty }}
                                    isDisabled={isLocked}
                                    onQueryChange={setSearch}
                                    onChange={(value) => chooseSource({ resumeId: Number(value) })}
                                />
                            </FormField>
                        </div>
                    }
                />
                <ResumeJsonPanel
                    control={control}
                    issues={issues}
                    droppedPaths={content.droppedPaths}
                    isLocked={isLocked}
                    onEdit={() => setRefusedIssues(NO_ISSUES)}
                />
            </form>
            <ConfirmDialog
                open={waitingSource !== null}
                onOpenChange={() => setWaitingSource(null)}
                title='고친 JSON 을 바꿀까요?'
                description='지금 입력한 JSON 이 사라지고 고른 내용으로 바뀝니다.'
                cancelLabel='취소'
                confirmLabel='바꾸기'
                onConfirm={() => {
                    if (waitingSource) applySource(waitingSource)
                }}
            />
            <SiteChangeDialog
                open={waitingInput !== null}
                onOpenChange={() => setWaitingInput(null)}
                onConfirm={() => {
                    if (waitingInput) send(waitingInput)
                }}
            />
            <UnsavedChangesGuard isDirty={isDirty && !create.isSuccess} labels={UNSAVED_CHANGES_LABELS} isHistoryGuarded />
        </EditorLayout>
    )
}
