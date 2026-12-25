'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { FileWarning, RotateCw, Upload } from 'lucide-react'
import { type FC, type ReactNode, type SubmitEvent, useEffect, useEffectEvent, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useForm, useFormState, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { type AdminSiteSettings, SITE_SETTINGS_ERROR_CODE, type SiteSettingsSaveRequest } from '@entities/site-settings/site-settings.schema'
import { SiteLinkSectionEditor, type SiteLinkSectionLabels } from '@features/site-settings-form/site-link-section-editor.client'
import { SiteProfileSectionEditor, type SiteProfileSectionLabels } from '@features/site-settings-form/site-profile-section-editor.client'
import {
    mergeSavedLinks,
    siteSettingsFormSchema,
    type SiteSettingsErrorLabels,
    type SiteSettingsFormValues,
    toSavedFormValues,
    toSiteSettingsFormValues,
    toSiteSettingsSaveRequest,
} from '@features/site-settings-form/site-settings-form.schema'
import { type ActionResult, runServerAction } from '@shared/api/action-result'
import { formatKstTime } from '@shared/lib/date'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'
import { PageBar, type PageBarProps } from '@shared/ui/page-bar'
import { SaveBar, type SaveBarLabels, type SaveStatus } from '@shared/ui/save-bar'
import { UnsavedChangesGuard, type UnsavedChangesGuardProps } from '@shared/ui/unsaved-changes-guard'

export type SiteSettingsSaveResult = ActionResult<AdminSiteSettings>

export type SiteSettingsFormLabels = {
    eyebrow?: string
    title: string
    saveBar: SaveBarLabels
    leave: UnsavedChangesGuardProps['labels']
    conflict: { title: string; description: string; reload: string; overwrite: string }
    saved: string
    saveFailed: string
    saveFailedByCode?: Readonly<Record<string, string>>
    reloaded: string
    reloadFailed: string
    profile: SiteProfileSectionLabels
    about: { eyebrow: string; title: string }
    tools: { eyebrow: string; title: string }
    links: SiteLinkSectionLabels
    errors: SiteSettingsErrorLabels
}

export type SiteSettingsFormProps = {
    initial: AdminSiteSettings
    labels: SiteSettingsFormLabels
    pageBar?: Pick<PageBarProps, 'lead' | 'isSticky'>
    /** Row below the title bar, such as the tabs of the menu. */
    toolbar?: ReactNode
    /** Drawn above the first section, inside the scroll area. */
    notice?: ReactNode
    /** Address of the link list. Each saved link gets a cell that opens `{linkDetailPath}/{id}`, named by `links.row.detail`. */
    linkDetailPath?: string
    onDirtyChange?: (isDirty: boolean) => void
    onSave: (request: SiteSettingsSaveRequest) => Promise<SiteSettingsSaveResult>
    onReload: () => Promise<AdminSiteSettings>
}

type PendingWork = 'saving' | 'overwriting' | 'reloading'
type SaveProblem = 'conflict' | 'failed'

const INVALID_FIELD_SELECTOR = '[aria-invalid="true"], [data-section-error]'
const FIRST_SECTION_SELECTOR = '[data-slot=site-profile-section-editor]'

const toPayloadKey = (values: SiteSettingsFormValues) => JSON.stringify(toSiteSettingsSaveRequest(values, ''))

/**
 * Edits the profile and links of the blog. The screen passes what saves and reads the settings, and gives the form a column that fills its height.
 * `onSave` may be the Server Action itself: a rejected call counts as a failed save, and the input stays.
 * A conflict takes the focus, because on a phone its notice is far above the save button. Closing the notice hands the focus to the first section.
 */
export const SiteSettingsForm: FC<SiteSettingsFormProps> = ({
    initial,
    labels,
    pageBar,
    toolbar,
    notice,
    linkDetailPath,
    onDirtyChange,
    onSave,
    onReload,
}) => {
    const formRef = useRef<HTMLFormElement>(null)
    const conflictRef = useRef<HTMLDivElement>(null)

    const [version, setVersion] = useState(initial.version)
    const [savedValues, setSavedValues] = useState(() => toSiteSettingsFormValues(initial))
    const [savedTime, setSavedTime] = useState<string>()
    const [pendingWork, setPendingWork] = useState<PendingWork | null>(null)
    const [problem, setProblem] = useState<SaveProblem | null>(null)

    const formId = useId()
    const conflictTitleId = useId()
    const { control, getValues, handleSubmit, reset } = useForm<SiteSettingsFormValues>({
        resolver: zodResolver(siteSettingsFormSchema),
        defaultValues: savedValues,
        shouldFocusError: false,
    })
    const [profile, about, tools] = useWatch({ control, name: ['profile', 'about', 'tools'] })
    const { errors } = useFormState({ control })

    const values = { profile, about, tools }
    const isDirty = toPayloadKey(values) !== toPayloadKey(savedValues)
    const isInvalid = Object.keys(errors).length > 0 && !siteSettingsFormSchema.safeParse(values).success
    const isBusy = pendingWork !== null
    const isSaving = isBusy && pendingWork !== 'reloading'

    const updateOutsideConflict = (update: () => void) => {
        const isConflictFocused = conflictRef.current?.contains(document.activeElement)

        flushSync(update)
        if (isConflictFocused) formRef.current?.querySelector<HTMLElement>(FIRST_SECTION_SELECTOR)?.focus({ preventScroll: true })
    }

    const applyLatest = (latestVersion: string, latestValues: SiteSettingsFormValues, nextValues = latestValues) => {
        setVersion(latestVersion)
        setSavedValues(latestValues)
        setProblem(null)
        reset(nextValues)
    }

    const save = async (submittedValues: SiteSettingsFormValues, options: Pick<SiteSettingsSaveRequest, 'version' | 'force'>) => {
        const result = await runServerAction(() => onSave({ ...toSiteSettingsSaveRequest(submittedValues, options.version), ...options }))
        setPendingWork(null)

        if (result.success) {
            const latestValues = toSavedFormValues(result.data, submittedValues)
            const currentValues = getValues()
            const isEditedMeanwhile = toPayloadKey(currentValues) !== toPayloadKey(submittedValues)

            updateOutsideConflict(() => {
                applyLatest(result.data.version, latestValues, isEditedMeanwhile ? mergeSavedLinks(currentValues, latestValues) : latestValues)
                setSavedTime(formatKstTime(new Date().toISOString()))
            })
            toast.success(labels.saved)
            return
        }

        const { code } = result.error
        if (code === SITE_SETTINGS_ERROR_CODE.CONFLICT) {
            flushSync(() => setProblem('conflict'))
            conflictRef.current?.focus()
            return
        }

        updateOutsideConflict(() => setProblem('failed'))
        toast.error(labels.saveFailedByCode?.[code] ?? labels.saveFailed)
    }

    const focusFirstInvalid = () => {
        setPendingWork(null)
        window.setTimeout(() => formRef.current?.querySelector<HTMLElement>(INVALID_FIELD_SELECTOR)?.focus())
    }

    const loadLatest = async () => {
        try {
            return await onReload()
        } catch {
            setPendingWork(null)
            toast.error(labels.reloadFailed)
            return null
        }
    }

    const handleFormSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (isBusy) return

        setPendingWork('saving')
        void handleSubmit((submittedValues) => save(submittedValues, { version }), focusFirstInvalid)()
    }

    const handleReload = async () => {
        setPendingWork('reloading')
        const latest = await loadLatest()
        if (!latest) return

        setPendingWork(null)
        updateOutsideConflict(() => applyLatest(latest.version, toSiteSettingsFormValues(latest)))
        toast.success(labels.reloaded)
    }

    const handleOverwrite = async () => {
        setPendingWork('overwriting')
        const latest = await loadLatest()
        if (!latest) return

        await handleSubmit((submittedValues) => save(submittedValues, { version: latest.version, force: true }), focusFirstInvalid)()
    }

    const handleReset = () => {
        reset(savedValues)
        setProblem(null)
    }

    const getStatus = (): SaveStatus => {
        if (isSaving) return 'saving'
        if (!isDirty) return savedTime && !problem ? 'saved' : 'clean'
        if (problem === 'conflict') return 'conflict'
        if (isInvalid) return 'invalid'

        return problem ?? 'dirty'
    }

    const reportDirty = useEffectEvent((nextIsDirty: boolean) => onDirtyChange?.(nextIsDirty))

    useEffect(() => reportDirty(isDirty), [isDirty])

    return (
        <div data-slot='site-settings-form' className='flex min-h-0 flex-1 flex-col'>
            <PageBar {...pageBar} eyebrow={labels.eyebrow} title={labels.title} />
            {toolbar}
            {problem === 'conflict' ? (
                <div
                    ref={conflictRef}
                    data-slot='site-settings-conflict'
                    role='group'
                    aria-labelledby={conflictTitleId}
                    tabIndex={-1}
                    className='shrink-0 border-b border-border bg-background p-3 outline-none sm:px-3.5'>
                    <ActionAlert
                        variant='destructive'
                        icon={<FileWarning />}
                        title={labels.conflict.title}
                        titleId={conflictTitleId}
                        description={labels.conflict.description}
                        actions={
                            <>
                                <BusyButton
                                    type='button'
                                    variant='outline'
                                    icon={<RotateCw aria-hidden='true' />}
                                    isBusy={pendingWork === 'reloading'}
                                    disabled={isSaving}
                                    onClick={handleReload}>
                                    {labels.conflict.reload}
                                </BusyButton>
                                <BusyButton
                                    type='button'
                                    variant='destructive'
                                    icon={<Upload aria-hidden='true' />}
                                    isBusy={isSaving}
                                    disabled={pendingWork === 'reloading'}
                                    onClick={handleOverwrite}>
                                    {labels.conflict.overwrite}
                                </BusyButton>
                            </>
                        }
                    />
                </div>
            ) : null}
            <VirtualScroll className='flex min-h-0 flex-1 flex-col' viewportClassName='relative flex min-h-0 flex-1 flex-col'>
                <div className='flex shrink-0 flex-col overflow-clip'>
                    {notice}
                    <form ref={formRef} id={formId} noValidate onSubmit={handleFormSubmit} className='@container/settings -mb-px'>
                        <div className='grid items-start @min-[96rem]/settings:grid-cols-2'>
                            <SiteProfileSectionEditor control={control} labels={labels.profile} errorLabels={labels.errors} />
                            <div className='flex min-w-0 flex-col self-stretch border-border @min-[96rem]/settings:border-s'>
                                <SiteLinkSectionEditor
                                    {...labels.about}
                                    control={control}
                                    section='about'
                                    linkDetailPath={linkDetailPath}
                                    labels={labels.links}
                                    errorLabels={labels.errors}
                                />
                                <SiteLinkSectionEditor
                                    {...labels.tools}
                                    control={control}
                                    section='tools'
                                    linkDetailPath={linkDetailPath}
                                    labels={labels.links}
                                    errorLabels={labels.errors}
                                />
                            </div>
                        </div>
                    </form>
                </div>
                <div
                    aria-hidden='true'
                    className='relative min-h-0 flex-1 overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-border'
                />
            </VirtualScroll>
            <SaveBar
                status={getStatus()}
                labels={labels.saveBar}
                savedTime={savedTime}
                formId={formId}
                isLocked={pendingWork === 'reloading'}
                saveSlot='site-settings-save'
                onReset={handleReset}
            />
            <UnsavedChangesGuard isDirty={isDirty} labels={labels.leave} isHistoryGuarded />
        </div>
    )
}
