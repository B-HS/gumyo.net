'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { useId, type FC } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Input } from '@sharpening/core/components/input'
import { useChangeUsername } from '@entities/trip/profile/profile.query'
import { usernameChangeSchema } from '@entities/trip/profile/profile.validate'
import { useRouter } from '@shared/i18n/navigation'
import { USERNAME_MAX_LENGTH } from '@shared/trip/constants/auth'
import { translateMessage } from '@shared/trip/lib/message-key'
import { BarButton } from '@shared/ui/bar-button'
import { joinIds } from '@shared/ui/join-ids'
import { SectionBar } from '@shared/ui/section-bar'
import { SettingsRow } from '@shared/ui/settings-row'

export type UsernameChangeRowProps = { currentUsername: string | null }

const usernameFormSchema = z.object({ username: usernameChangeSchema })

/**
 * Section that changes the username at once, apart from the save bar. The button is blocked while the input is the current name.
 */
export const UsernameChangeRow: FC<UsernameChangeRowProps> = ({ currentUsername }) => {
    const t = useTranslations()
    const id = useId()
    const router = useRouter()
    const changeUsername = useChangeUsername()
    const form = useForm({ resolver: zodResolver(usernameFormSchema), defaultValues: { username: currentUsername ?? '' } })
    const username = useWatch({ control: form.control, name: 'username' })

    const { errors, defaultValues } = form.formState
    const titleId = `${id}-title`
    const inputId = `${id}-username`
    const hintId = `${inputId}-hint`
    const errorId = `${inputId}-error`
    const error = errors.username?.message && translateMessage(t, errors.username.message)
    const isUnchanged = username.trim().toLowerCase() === defaultValues?.username

    const handleSubmit = form.handleSubmit((values) => {
        if (isUnchanged || changeUsername.isPending) return

        changeUsername.mutate(values.username, {
            onSuccess: (saved) => {
                form.reset({ username: saved.username ?? '' })
                router.refresh()
            },
        })
    })

    return (
        <section aria-labelledby={titleId} className='flex min-w-0 flex-col'>
            <SectionBar title={t('profile.username.title')} titleId={titleId} />
            <form noValidate onSubmit={handleSubmit}>
                <SettingsRow
                    label={t('auth.welcome.usernameLabel')}
                    htmlFor={inputId}
                    description={t('profile.username.description')}
                    descriptionId={hintId}
                    error={error}
                    errorId={errorId}
                    action={
                        <BarButton
                            type='submit'
                            line='none'
                            label={t('profile.username.submit')}
                            isBusy={changeUsername.isPending}
                            busyLabel={t('profile.username.submitting')}
                            isBlocked={isUnchanged}
                        />
                    }>
                    <Input
                        id={inputId}
                        autoComplete='username'
                        autoCapitalize='none'
                        autoCorrect='off'
                        spellCheck={false}
                        maxLength={USERNAME_MAX_LENGTH}
                        placeholder={t('profile.username.placeholder')}
                        readOnly={changeUsername.isPending}
                        aria-invalid={Boolean(error)}
                        aria-describedby={joinIds(error ? errorId : null, hintId)}
                        {...form.register('username')}
                    />
                </SettingsRow>
            </form>
        </section>
    )
}
