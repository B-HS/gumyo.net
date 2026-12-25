'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { useId, type FC } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Input } from '@sharpening/core/components/input'
import { Textarea } from '@sharpening/core/components/textarea'
import { useUpdateProfile } from '@entities/trip/profile/profile.query'
import type { ProfileSettings } from '@entities/trip/profile/profile.type'
import { profileUpdateSchema } from '@entities/trip/profile/profile.validate'
import { useUploadImage } from '@entities/trip/upload/upload.query'
import type { UploadedImage } from '@entities/upload/upload.api'
import { ImageField } from '@features/image-field/image-field'
import { EMPTY_TO_NULL } from '@features/trip/form/form-value'
import { TripForm } from '@features/trip/form/trip-form'
import { useRouter } from '@shared/i18n/navigation'
import { PROFILE_BIO_MAX_LENGTH, PROFILE_NAME_MAX_LENGTH } from '@shared/trip/constants/community'
import { UPLOAD_IMAGE_ACCEPT } from '@shared/trip/constants/upload'
import { translateMessage } from '@shared/trip/lib/message-key'
import { SettingsRow } from '@shared/ui/settings-row'
import { UserAvatar } from '@shared/ui/user-avatar'

export type ProfileSettingsFormProps = { settings: ProfileSettings; isUploadEnabled: boolean }

const AVATAR_SIZE = 44
const BANNER_SIZES = '100vw'

const profileImageSchema = z.object({ uploadId: z.string().nullable(), url: z.string() }).nullable()
const profileSettingsFormSchema = profileUpdateSchema
    .pick({ name: true, bio: true })
    .extend({ avatar: profileImageSchema, banner: profileImageSchema })

type ProfileImage = z.infer<typeof profileImageSchema>
type ProfileFormInput = z.input<typeof profileSettingsFormSchema>
type ProfileFormValues = z.output<typeof profileSettingsFormSchema>

const toSavedImage = (url: string | null): ProfileImage => (url ? { uploadId: null, url } : null)

const toFormValues = ({ name, bio, image, bannerUrl }: ProfileSettings): ProfileFormInput => ({
    name,
    bio,
    avatar: toSavedImage(image),
    banner: toSavedImage(bannerUrl),
})

const toUploadId = (image: ProfileImage, hasSavedImage: boolean) => {
    if (image === null) return hasSavedImage ? null : undefined
    return image.uploadId ?? undefined
}

/**
 * Profile form of the settings screen. The pictures are form values, so changing only a picture can be saved, reset and guarded like the text.
 * Place it inside `FormScope` and an `@container/settings` element.
 */
export const ProfileSettingsForm: FC<ProfileSettingsFormProps> = ({ settings, isUploadEnabled }) => {
    const t = useTranslations()
    const id = useId()
    const router = useRouter()
    const uploadAvatar = useUploadImage('avatar')
    const uploadBanner = useUploadImage('banner')
    const updateProfile = useUpdateProfile()
    const form = useForm<ProfileFormInput, unknown, ProfileFormValues>({
        resolver: zodResolver(profileSettingsFormSchema),
        defaultValues: toFormValues(settings),
    })
    const [name, avatar, banner] = useWatch({ control: form.control, name: ['name', 'avatar', 'banner'] })

    const { errors, defaultValues } = form.formState
    const nameId = `${id}-name`
    const bioId = `${id}-bio`
    const nameError = errors.name?.message && translateMessage(t, errors.name.message)
    const bioError = errors.bio?.message && translateMessage(t, errors.bio.message)

    const setImage = (field: 'avatar' | 'banner', image: UploadedImage | null) =>
        form.setValue(field, image && { uploadId: image.id, url: image.url }, { shouldDirty: true })

    const handleSubmit = async (values: ProfileFormValues) => {
        const saved = await updateProfile.mutateAsync({
            name: values.name,
            bio: values.bio,
            avatarUploadId: toUploadId(values.avatar, Boolean(defaultValues?.avatar)),
            bannerUploadId: toUploadId(values.banner, Boolean(defaultValues?.banner)),
        })
        router.refresh()
        return toFormValues(saved)
    }

    const imageFieldProps = {
        hint: isUploadEnabled ? undefined : t('error.uploadDisabled'),
        accept: UPLOAD_IMAGE_ACCEPT,
        selectLabel: t('profile.image.upload'),
        removeLabel: t('profile.image.remove'),
        uploadingLabel: t('profile.image.uploading'),
        isSelectDisabled: !isUploadEnabled,
    }

    return (
        <TripForm
            form={form}
            label={t('profile.settings.title')}
            isBlocked={uploadAvatar.isPending || uploadBanner.isPending}
            onSubmit={handleSubmit}>
            <ImageField
                {...imageFieldProps}
                label={t('profile.form.banner')}
                layout='banner'
                preview={banner ? <Image src={banner.url} alt='' sizes={BANNER_SIZES} fill /> : null}
                isUploading={uploadBanner.isPending}
                canRemove={banner !== null}
                onSelect={(file) => uploadBanner.mutate(file, { onSuccess: (image) => setImage('banner', image) })}
                onRemove={() => setImage('banner', null)}
            />
            <ImageField
                {...imageFieldProps}
                label={t('profile.form.avatar')}
                preview={<UserAvatar name={name} avatarUrl={avatar?.url ?? null} size={AVATAR_SIZE} />}
                isUploading={uploadAvatar.isPending}
                canRemove={avatar !== null}
                onSelect={(file) => uploadAvatar.mutate(file, { onSuccess: (image) => setImage('avatar', image) })}
                onRemove={() => setImage('avatar', null)}
            />
            <SettingsRow label={t('profile.form.name')} htmlFor={nameId} error={nameError} errorId={`${nameId}-error`}>
                <Input
                    id={nameId}
                    autoComplete='nickname'
                    maxLength={PROFILE_NAME_MAX_LENGTH}
                    aria-invalid={Boolean(nameError)}
                    aria-describedby={nameError ? `${nameId}-error` : undefined}
                    {...form.register('name')}
                />
            </SettingsRow>
            <SettingsRow isWide label={t('profile.form.bio')} htmlFor={bioId} error={bioError} errorId={`${bioId}-error`}>
                <Textarea
                    id={bioId}
                    className='field-sizing-content max-h-80 min-h-20 resize-none'
                    maxLength={PROFILE_BIO_MAX_LENGTH}
                    aria-invalid={Boolean(bioError)}
                    aria-describedby={bioError ? `${bioId}-error` : undefined}
                    {...form.register('bio', EMPTY_TO_NULL)}
                />
            </SettingsRow>
        </TripForm>
    )
}
