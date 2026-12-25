'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { type FC, type PropsWithChildren, type SubmitEvent, useId, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { profileFormSchema, type ProfileFormValues } from '@features/storage/profile-form/profile-form.schema'
import { SaveBar, type SaveStatus } from '@shared/ui/save-bar'
import { Section } from '@shared/ui/section'
import { SettingsRow } from '@shared/ui/settings-row'
import { UnsavedChangesGuard } from '@shared/ui/unsaved-changes-guard'

export type ProfileFormProps = PropsWithChildren<{
    name: string
    email: string
    onSave: (values: ProfileFormValues) => Promise<boolean>
}>

const formatSavedTime = (date: Date) => date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

export const ProfileForm: FC<ProfileFormProps> = ({ name, email, onSave, children }) => {
    const [savedName, setSavedName] = useState(name)
    const [savedTime, setSavedTime] = useState<string>()
    const [hasFailed, setHasFailed] = useState(false)

    const t = useTranslations()
    const formId = useId()
    const nameId = useId()
    const emailId = useId()
    const { control, formState, handleSubmit, register, reset } = useForm({
        resolver: zodResolver(profileFormSchema),
        defaultValues: { name },
    })

    const currentName = useWatch({ control, name: 'name' })

    const { errors, isSubmitting } = formState
    const nameErrorId = `${nameId}-error`
    const emailHintId = `${emailId}-hint`
    const isInvalid = errors.name !== undefined
    const isDirty = currentName.trim() !== savedName

    const save = async (values: ProfileFormValues) => {
        const isSaved = await onSave(values)
        setHasFailed(!isSaved)
        if (!isSaved) return

        setSavedName(values.name)
        setSavedTime(formatSavedTime(new Date()))
        reset(values)
    }

    const handleFormSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (isDirty && !isSubmitting) void handleSubmit(save)(event)
    }

    const handleReset = () => {
        reset({ name: savedName })
        setHasFailed(false)
    }

    const getStatus = (): SaveStatus => {
        if (isSubmitting) return 'saving'
        if (!isDirty) return savedTime && !hasFailed ? 'saved' : 'clean'
        if (isInvalid) return 'invalid'

        return hasFailed ? 'failed' : 'dirty'
    }

    return (
        <>
            <VirtualScroll
                className='flex flex-1 flex-col md:min-h-0'
                viewportClassName='relative flex flex-1 flex-col focus-visible:-outline-offset-1 max-md:overflow-visible md:min-h-0'>
                <div className='flex shrink-0 grow flex-col overflow-y-clip'>
                    <div className='-mb-px flex grow flex-col'>
                        {children}
                        <Section title={t('profileEdit')} description={t('profileEditDesc')}>
                            <form id={formId} noValidate onSubmit={handleFormSubmit} className='@container/settings'>
                                <SettingsRow
                                    label={t('name')}
                                    htmlFor={nameId}
                                    error={isInvalid ? t('profileNameRequired') : undefined}
                                    errorId={nameErrorId}>
                                    <Input
                                        {...register('name')}
                                        id={nameId}
                                        readOnly={isSubmitting}
                                        aria-invalid={isInvalid || undefined}
                                        aria-describedby={isInvalid ? nameErrorId : undefined}
                                    />
                                </SettingsRow>
                                <SettingsRow label={t('email')} htmlFor={emailId} description={t('profileEmailHint')} descriptionId={emailHintId}>
                                    <Input id={emailId} type='email' value={email} disabled aria-describedby={emailHintId} />
                                </SettingsRow>
                            </form>
                        </Section>
                    </div>
                </div>
            </VirtualScroll>
            <SaveBar
                status={getStatus()}
                labels={{
                    dirty: t('saveDirty'),
                    saving: t('savePending'),
                    saved: t('saveDone'),
                    failed: t('saveFailed'),
                    conflict: t('saveFailed'),
                    invalid: t('saveInvalid'),
                    reset: t('resetChanges'),
                    save: t('ui.save'),
                    resetTitle: t('resetTitle'),
                    resetDescription: t('resetDescription'),
                    resetConfirm: t('resetChanges'),
                    resetCancel: t('ui.cancel'),
                }}
                savedTime={savedTime}
                formId={formId}
                onReset={handleReset}
            />
            <UnsavedChangesGuard
                isDirty={isDirty}
                labels={{
                    title: t('leaveTitle'),
                    description: t('leaveDescription'),
                    confirm: t('leaveConfirm'),
                    cancel: t('ui.cancel'),
                }}
            />
        </>
    )
}
