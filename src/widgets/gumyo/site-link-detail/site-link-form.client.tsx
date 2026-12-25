'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { FileWarning, RotateCw, TriangleAlert, Upload } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { type FC, type SubmitEvent, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useForm, useFormState, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { saveSiteSettingsAction } from '@entities/site-settings/site-settings.action'
import { fetchAdminSiteSettings } from '@entities/site-settings/site-settings.client'
import { type AdminSiteSettings, SITE_SETTINGS_ERROR_CODE, type SiteSettingsSaveRequest } from '@entities/site-settings/site-settings.schema'
import { EditorLayout } from '@features/gumyo/editor-detail/editor-layout'
import { NeighborNav } from '@features/gumyo/neighbor-nav/neighbor-nav'
import { RecordActions } from '@features/gumyo/record-detail/record-actions'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { isApiError } from '@shared/api/api-error'
import { SAVE_BAR_LABELS, UNSAVED_CHANGES_LABELS } from '@shared/gumyo/constants/label'
import { useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'
import { formatKstTime } from '@shared/lib/date'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { FactList } from '@shared/ui/fact-list'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'
import { SaveBar, type SaveStatus } from '@shared/ui/save-bar'
import { Section } from '@shared/ui/section'
import { UnsavedChangesGuard } from '@shared/ui/unsaved-changes-guard'
import {
    createSiteLinkChange,
    createSiteLinkRemoval,
    findSiteLink,
    type FoundSiteLink,
    listFullSections,
    readSavedLinkId,
} from '@widgets/gumyo/site-link-detail/change-site-link'
import { SiteLinkFields } from '@widgets/gumyo/site-link-detail/site-link-fields.client'
import {
    createSiteLinkFormSchema,
    isSameSiteLink,
    type SiteLinkFormInput,
    type SiteLinkFormOutput,
    toSiteLinkFormInput,
} from '@widgets/gumyo/site-link-detail/site-link-form.schema'
import { createSiteLinkPath, SITE_LINK_LIST_PATH } from '@widgets/gumyo/site-link-detail/site-link-path'

export type SiteLinkFormProps = {
    initialSettings: AdminSiteSettings
    initialLink: FoundSiteLink
    linkId: number
    canWrite: boolean
    canDelete: boolean
    /** Called when the link turns out to be gone. */
    onMissing: () => void
}

type SaveInput = { values: SiteLinkFormOutput; isForced: boolean }
type SaveProblem = 'conflict' | 'failed'

const SAVE_KEY = 's'
const REASON_TEXT = new Map([
    ['section', '구역이 지금 규칙에 없습니다.'],
    ['href', '주소가 지금 규칙에 맞지 않습니다.'],
    ['icon', '아이콘이 지금 규칙에 없습니다.'],
])

const requestSave = async (request: SiteSettingsSaveRequest) => unwrapActionResult(await runServerAction(() => saveSiteSettingsAction(request)))

const createNeighborPath = (linkId: number | null) => (linkId === null ? null : createSiteLinkPath(linkId))

const isConflict = (error: Error) => isApiError(error) && error.code === SITE_SETTINGS_ERROR_CODE.CONFLICT

export const SiteLinkForm: FC<SiteLinkFormProps> = ({ initialSettings, initialLink, linkId, canWrite, canDelete, onMissing }) => {
    const formRef = useRef<HTMLFormElement>(null)
    const conflictRef = useRef<HTMLDivElement>(null)

    const [settings, setSettings] = useState(initialSettings)
    const [link, setLink] = useState(initialLink)
    const [problem, setProblem] = useState<SaveProblem | null>(null)
    const [savedTime, setSavedTime] = useState<string>()
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)

    const formId = useId()
    const conflictTitleId = useId()
    const router = useRouter()
    const savedInput = toSiteLinkFormInput(link)
    const { control, handleSubmit, reset, setFocus, trigger } = useForm<SiteLinkFormInput, unknown, SiteLinkFormOutput>({
        resolver: zodResolver(createSiteLinkFormSchema(listFullSections(settings, linkId))),
        defaultValues: savedInput,
    })
    const [section, label, href, icon, isHide] = useWatch({ control, name: ['section', 'label', 'href', 'icon', 'isHide'] })
    const { errors, isSubmitted } = useFormState({ control })

    const isDirty = !isSameSiteLink({ section, label, href, icon, isHide }, savedInput)
    const isInvalid = Object.keys(errors).length > 0

    const applyLatest = (latestSettings: AdminSiteSettings, latestLink: FoundSiteLink) => {
        flushSync(() => {
            setSettings(latestSettings)
            setLink(latestLink)
            setProblem(null)
            reset(toSiteLinkFormInput(latestLink))
        })
        if (problem === 'conflict') setFocus('label')
    }

    const save = useConsoleMutation({
        mutationFn: async ({ values, isForced }: SaveInput) => {
            const base = isForced ? await fetchAdminSiteSettings() : settings
            const request = createSiteLinkChange(base, linkId, values)
            return requestSave(isForced ? { ...request, force: true } : request)
        },
        successMessage: '저장했습니다.',
        onSuccess: (saved, { values }) => {
            const savedId = readSavedLinkId(saved, linkId, values.section)
            const savedLink = savedId === undefined ? null : findSiteLink(saved, savedId)
            if (savedLink === null) {
                onMissing()
                return
            }

            applyLatest(saved, savedLink)
            setSavedTime(formatKstTime(new Date().toISOString()))
            if (savedLink.id !== linkId) router.replace(createSiteLinkPath(savedLink.id))
        },
    })
    const reload = useConsoleMutation({
        mutationFn: fetchAdminSiteSettings,
        toErrorMessage: (error) => getConsoleErrorMessage(error, '최신 내용을 불러오지 못했습니다.'),
        onSuccess: (latest) => {
            const latestLink = findSiteLink(latest, linkId)
            if (latestLink === null) {
                onMissing()
                return
            }

            applyLatest(latest, latestLink)
            toast.success('최신 내용을 불러왔습니다.')
        },
    })
    const remove = useConsoleMutation({
        mutationFn: () => requestSave(createSiteLinkRemoval(settings, linkId)),
        successMessage: '링크를 삭제했습니다.',
        onSuccess: () => router.replace(SITE_LINK_LIST_PATH),
    })

    const isMoving = link.id !== linkId
    const isLocked = save.isPending || reload.isPending || remove.isPending || remove.isSuccess || isMoving

    const handleError = (error: Error, fallback: string) => {
        if (isConflict(error)) {
            flushSync(() => setProblem('conflict'))
            conflictRef.current?.focus()
            return
        }

        toast.error(getConsoleErrorMessage(error, fallback, { VALIDATION_ERROR: '입력을 확인하세요.' }))
    }

    const handleSaveError = (error: Error) => {
        if (!isConflict(error) && problem !== 'conflict') setProblem('failed')
        handleError(error, '저장하지 못했습니다.')
    }

    const submit = (isForced: boolean) => handleSubmit((values) => save.mutate({ values, isForced }, { onError: handleSaveError }))()

    const handleSubmitEvent = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (canWrite && !isLocked && isDirty) void submit(false)
    }

    const handleDelete = async () => {
        try {
            await remove.mutateAsync()
        } catch (error) {
            if (error instanceof Error) handleError(error, '링크를 삭제하지 못했습니다.')
            setIsDeleteOpen(false)
            return false
        }
    }

    const handleDeleteCloseFocus = (event: Event) => {
        if (!remove.isError || !conflictRef.current) return

        event.preventDefault()
        conflictRef.current.focus()
    }

    const handleReset = () => {
        reset(savedInput)
        setProblem(null)
    }

    const getStatus = (): SaveStatus => {
        if (save.isPending) return 'saving'
        if (problem === 'conflict') return 'conflict'
        if (!isDirty) return savedTime ? 'saved' : 'clean'
        if (isInvalid) return 'invalid'
        return problem ?? 'dirty'
    }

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
            back={{ href: SITE_LINK_LIST_PATH, label: '링크 목록' }}
            title={link.label}
            end={
                link.place ? (
                    <NeighborNav
                        previous={createNeighborPath(link.place.previousId)}
                        next={createNeighborPath(link.place.nextId)}
                        position={link.place}
                    />
                ) : undefined
            }
            properties={
                <>
                    <Section title='속성' variant='rail' className='bg-sidebar'>
                        <FactList
                            variant='rail'
                            items={[
                                { id: 'id', label: '번호', value: link.id, isMono: true },
                                { id: 'slug', label: '주소 이름', value: link.slug, isMono: true },
                                { id: 'order', label: '순서', value: link.place ? `${link.place.index} / ${link.place.total}` : '없음' },
                            ]}
                        />
                    </Section>
                    {canDelete ? (
                        <RecordActions
                            items={[
                                {
                                    id: 'delete',
                                    label: '링크 삭제',
                                    buttonLabel: '삭제',
                                    isDestructive: true,
                                    isDisabled: isLocked,
                                    onAction: () => setIsDeleteOpen(true),
                                },
                            ]}
                        />
                    ) : null}
                </>
            }
            saveBar={
                canWrite ? (
                    <SaveBar
                        status={getStatus()}
                        labels={SAVE_BAR_LABELS}
                        savedTime={savedTime}
                        formId={formId}
                        hasShortcut
                        isLocked={isLocked && !save.isPending}
                        onReset={handleReset}
                    />
                ) : undefined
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
                        description='다시 불러오면 지금 입력한 내용이 사라집니다. 덮어쓰면 이 링크만 내 내용으로 바뀌고 나머지 설정은 최신 내용으로 남습니다.'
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
                                    disabled={reload.isPending || !isDirty}
                                    onClick={() => void submit(true)}>
                                    내 내용으로 덮어쓰기
                                </BusyButton>
                            </>
                        }
                    />
                </div>
            ) : null}
            {link.reason === null ? null : (
                <div className='shrink-0 border-b border-border bg-background p-3.5'>
                    <ActionAlert
                        variant='destructive'
                        icon={<TriangleAlert />}
                        title='규칙에 어긋나 블로그에 보이지 않는 링크입니다'
                        description={`${REASON_TEXT.get(link.reason) ?? ''} 고쳐서 저장하면 새 번호로 구역의 맨 뒤에 들어갑니다.`.trim()}
                    />
                </div>
            )}
            <form
                ref={formRef}
                id={formId}
                noValidate
                onSubmit={handleSubmitEvent}
                onKeyDown={preventComposingEnter}
                className='flex min-w-0 flex-col'>
                <SiteLinkFields
                    control={control}
                    isLocked={isLocked}
                    isReadOnly={!canWrite}
                    onSectionChange={() => {
                        if (isSubmitted) void trigger()
                    }}
                />
            </form>
            <ConfirmDialog
                open={isDeleteOpen}
                onOpenChange={setIsDeleteOpen}
                title={`'${link.label}' 링크를 삭제할까요?`}
                description='블로그에서 바로 사라지고 되돌릴 수 없습니다.'
                cancelLabel='취소'
                confirmLabel='삭제'
                pendingLabel='삭제 중'
                onConfirm={handleDelete}
                onCloseAutoFocus={handleDeleteCloseFocus}
            />
            <UnsavedChangesGuard isDirty={isDirty && !remove.isSuccess} labels={UNSAVED_CHANGES_LABELS} isHistoryGuarded />
        </EditorLayout>
    )
}
