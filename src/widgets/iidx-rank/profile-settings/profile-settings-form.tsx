'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { type FC, type PropsWithChildren, type SubmitEvent, useId, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import type { z } from 'zod'
import { FieldError } from '@sharpening/core/components/field'
import { Input } from '@sharpening/core/components/input'
import { Switch } from '@sharpening/core/components/switch'
import { Textarea } from '@sharpening/core/components/textarea'
import { authClient } from '@entities/auth/auth-client'
import { FILE_UPLOAD_RULES, getFileUrl, UploadResponseSchema } from '@entities/iidx-rank/file/file.dto'
import {
    HANDLE_TAKEN_ERROR_CODE,
    type MyProfile,
    PROFILE_BIO_MAX_LENGTH,
    PROFILE_NAME_MAX_LENGTH,
    PROFILE_NAME_MIN_LENGTH,
    ProfileUpdateInputSchema,
} from '@entities/iidx-rank/profile/profile.dto'
import { useUpdateMyProfile } from '@entities/iidx-rank/profile/profile.query'
import { uploadImage } from '@entities/upload/upload.api'
import { PageFrame } from '@features/app-shell/page-frame'
import { ImageField } from '@features/image-field/image-field'
import { BYTES_PER_MEGABYTE } from '@shared/constants/file-size'
import { getApiErrorCode } from '@shared/iidx-rank/lib/get-api-error-code'
import { getSaveErrorKey } from '@shared/iidx-rank/lib/get-save-error-key'
import { getUploadErrorKey } from '@shared/iidx-rank/lib/get-upload-error-key'
import { formatKstTime } from '@shared/lib/date'
import { getImageFileIssue } from '@shared/lib/image-file'
import { SaveBar } from '@shared/ui/save-bar'
import { Section } from '@shared/ui/section'
import { SettingsRow } from '@shared/ui/settings-row'
import { UnsavedChangesGuard } from '@shared/ui/unsaved-changes-guard'
import { UserAvatar } from '@shared/ui/user-avatar'
import { getSaveStatus } from '@shared/ui/get-save-status'

type ProfileSettingsFormProps = PropsWithChildren<{ profile: MyProfile }>

type ProfileFormValues = z.input<typeof ProfileUpdateInputSchema>

const AVATAR_RULE = FILE_UPLOAD_RULES.avatar
const AVATAR_SIZE = 44
const AVATAR_LIMIT = { megabytes: AVATAR_RULE.maxBytes / BYTES_PER_MEGABYTE }
const NAME_LIMIT = { min: PROFILE_NAME_MIN_LENGTH, max: PROFILE_NAME_MAX_LENGTH }
const BIO_LIMIT = { max: PROFILE_BIO_MAX_LENGTH }
const HANDLE_TAKEN_ERROR_TYPE = 'taken'
const AVATAR_ISSUE_KEY = {
    empty: 'common.emptyFile',
    unsupportedType: 'settings.avatarTypeError',
    tooLarge: 'settings.avatarSizeError',
} as const satisfies Record<NonNullable<ReturnType<typeof getImageFileIssue>>, string>
const DESCRIPTION_CLASS_NAME = 'border-b border-border px-3.5 py-2.5 text-2xs leading-4 text-muted-foreground'
const SECTION_CLASS_NAME = 'last:border-b'
const SECTION_CONTENT_CLASS_NAME = '*:last:border-b-0'

const toFormValues = ({ name, handle, bio, isPublic, avatarKey }: MyProfile) => ({ name, handle, bio, isPublic, avatarKey })

/**
 * Screen of the profile form. The save bar covers this form only, so `children` are the sections that act at once.
 */
export const ProfileSettingsForm: FC<ProfileSettingsFormProps> = ({ profile, children }) => {
    const [isUploading, setIsUploading] = useState(false)
    const [savedTime, setSavedTime] = useState<string>()

    const t = useTranslations()
    const id = useId()
    const form = useForm<ProfileFormValues>({ resolver: zodResolver(ProfileUpdateInputSchema), defaultValues: toFormValues(profile) })
    const [avatarKey, name] = useWatch({ control: form.control, name: ['avatarKey', 'name'] })
    const updateProfile = useUpdateMyProfile(profile.userId)
    const { refetch: refetchSession } = authClient.useSession()

    const { errors, isDirty } = form.formState
    const isSaving = updateProfile.isPending
    const formId = `${id}-form`
    const nameId = `${id}-name`
    const handleId = `${id}-handle`
    const bioId = `${id}-bio`
    const publicId = `${id}-public`
    const nameError = errors.name && t('settings.nameError', NAME_LIMIT)
    const handleError = errors.handle && t(errors.handle.type === HANDLE_TAKEN_ERROR_TYPE ? 'settings.handleTaken' : 'settings.handleError')
    const bioError = errors.bio && t('settings.bioError', BIO_LIMIT)

    const hasFailed = updateProfile.isError && getApiErrorCode(updateProfile.error) !== HANDLE_TAKEN_ERROR_CODE
    const status = getSaveStatus({
        isSaving,
        isDirty,
        isInvalid: Object.keys(errors).length > 0,
        problem: hasFailed ? 'failed' : null,
        hasSaved: Boolean(savedTime),
    })

    const handleAvatarSelect = async (file: File) => {
        const issue = getImageFileIssue(file, AVATAR_RULE)
        if (issue) {
            toast.error(t(AVATAR_ISSUE_KEY[issue], AVATAR_LIMIT))
            return
        }

        setIsUploading(true)
        try {
            const uploaded = await uploadImage(file, 'avatar', UploadResponseSchema)
            form.setValue('avatarKey', uploaded.id, { shouldDirty: true })
        } catch (error) {
            toast.error(t(getUploadErrorKey(error) ?? 'settings.avatarUploadError'))
        } finally {
            setIsUploading(false)
        }
    }

    const applySaved = (saved: MyProfile, submittedValues: ProfileFormValues) => {
        const currentValues = form.getValues()

        form.reset(toFormValues(saved))
        if (JSON.stringify(currentValues) !== JSON.stringify(submittedValues)) form.reset(currentValues, { keepDefaultValues: true })
        setSavedTime(formatKstTime(new Date().toISOString()))
        void refetchSession()
    }

    const save = form.handleSubmit((values) => {
        const submittedValues = { ...form.getValues() }

        updateProfile.mutate(values, {
            onSuccess: (saved) => applySaved(saved, submittedValues),
            onError: (error) => {
                if (getApiErrorCode(error) === HANDLE_TAKEN_ERROR_CODE)
                    form.setError('handle', { type: HANDLE_TAKEN_ERROR_TYPE }, { shouldFocus: true })
            },
        })
    })

    const handleFormSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (isSaving || isUploading || !isDirty) return

        void save()
    }

    const handleReset = () => {
        form.reset()
        updateProfile.reset()
    }

    return (
        <PageFrame
            title={t('settings.title')}
            description={t('settings.description')}
            bottom={
                <>
                    {status === 'failed' ? (
                        <FieldError className='shrink-0 border-t border-border bg-card px-3.5 py-2.5'>
                            {t(getSaveErrorKey(updateProfile.error, 'settings.saveError'))}
                        </FieldError>
                    ) : null}
                    <SaveBar
                        status={status}
                        savedTime={savedTime}
                        formId={formId}
                        isLocked={isUploading}
                        labels={{
                            dirty: t('board.discardConfirmTitle'),
                            saving: t('common.saving'),
                            saved: t('settings.saveBar.saved'),
                            failed: t('settings.saveBar.failed'),
                            conflict: t('settings.saveBar.conflict'),
                            invalid: t('settings.saveBar.invalid'),
                            reset: t('settings.saveBar.reset'),
                            resetTitle: t('settings.saveBar.resetTitle'),
                            resetDescription: t('settings.saveBar.resetDescription'),
                            resetConfirm: t('settings.saveBar.reset'),
                            resetCancel: t('ui.cancel'),
                            save: t('ui.save'),
                        }}
                        onReset={handleReset}
                    />
                    <UnsavedChangesGuard
                        isDirty={isDirty}
                        labels={{
                            title: t('board.discardConfirmTitle'),
                            description: t('board.discardConfirmDescription'),
                            confirm: t('board.discardConfirm'),
                            cancel: t('board.discardCancel'),
                        }}
                    />
                </>
            }>
            <form id={formId} noValidate onSubmit={handleFormSubmit} aria-busy={isSaving || isUploading} className='@container/settings min-w-0'>
                <div className='grid @min-[96rem]/settings:grid-cols-2'>
                    <Section title={t('settings.profileSection')} className={SECTION_CLASS_NAME} contentClassName={SECTION_CONTENT_CLASS_NAME}>
                        <p className={DESCRIPTION_CLASS_NAME}>{t('settings.profileSectionDescription')}</p>
                        <ImageField
                            label={t('settings.avatarLabel')}
                            hint={t('settings.avatarHint', AVATAR_LIMIT)}
                            preview={<UserAvatar name={name} avatarUrl={avatarKey ? getFileUrl(avatarKey) : null} size={AVATAR_SIZE} />}
                            accept={AVATAR_RULE.mimeTypes.join(',')}
                            selectLabel={t('settings.avatarSelect')}
                            removeLabel={t('settings.avatarRemove')}
                            isUploading={isUploading}
                            uploadingLabel={t('settings.avatarUploading')}
                            isSelectDisabled={isSaving}
                            canRemove={avatarKey !== null && !isSaving}
                            onSelect={handleAvatarSelect}
                            onRemove={() => form.setValue('avatarKey', null, { shouldDirty: true })}
                        />
                        <SettingsRow label={t('settings.nameLabel')} htmlFor={nameId} error={nameError} errorId={`${nameId}-error`}>
                            <Input
                                id={nameId}
                                autoComplete='nickname'
                                aria-invalid={Boolean(nameError)}
                                aria-describedby={nameError ? `${nameId}-error` : undefined}
                                {...form.register('name')}
                            />
                        </SettingsRow>
                        <SettingsRow
                            label={t('settings.handleLabel')}
                            htmlFor={handleId}
                            description={t('settings.handleHint')}
                            descriptionId={`${handleId}-hint`}
                            error={handleError}
                            errorId={`${handleId}-error`}>
                            <Input
                                id={handleId}
                                autoComplete='username'
                                autoCapitalize='none'
                                autoCorrect='off'
                                spellCheck={false}
                                aria-invalid={Boolean(handleError)}
                                aria-describedby={handleError ? `${handleId}-error ${handleId}-hint` : `${handleId}-hint`}
                                {...form.register('handle')}
                            />
                        </SettingsRow>
                        <SettingsRow
                            isWide
                            label={t('settings.bioLabel')}
                            htmlFor={bioId}
                            description={t('settings.bioHint', BIO_LIMIT)}
                            descriptionId={`${bioId}-hint`}
                            error={bioError}
                            errorId={`${bioId}-error`}>
                            <Textarea
                                id={bioId}
                                aria-invalid={Boolean(bioError)}
                                aria-describedby={bioError ? `${bioId}-error ${bioId}-hint` : `${bioId}-hint`}
                                className='field-sizing-content max-h-80 resize-none'
                                {...form.register('bio')}
                            />
                        </SettingsRow>
                    </Section>
                    <Section
                        title={t('settings.visibilitySection')}
                        className={`${SECTION_CLASS_NAME} @min-[96rem]/settings:border-s`}
                        contentClassName={SECTION_CONTENT_CLASS_NAME}>
                        <p className={DESCRIPTION_CLASS_NAME}>{t('settings.visibilitySectionDescription')}</p>
                        <SettingsRow
                            label={t('settings.publicLabel')}
                            htmlFor={publicId}
                            description={t('settings.publicDescription')}
                            descriptionId={`${publicId}-hint`}>
                            <Controller
                                control={form.control}
                                name='isPublic'
                                render={({ field }) => (
                                    <Switch
                                        ref={field.ref}
                                        id={publicId}
                                        checked={field.value}
                                        disabled={isSaving}
                                        aria-describedby={`${publicId}-hint`}
                                        onBlur={field.onBlur}
                                        onCheckedChange={field.onChange}
                                    />
                                )}
                            />
                        </SettingsRow>
                    </Section>
                </div>
            </form>
            {children}
        </PageFrame>
    )
}
