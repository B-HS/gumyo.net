'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { useState, type FC, type FormEvent } from 'react'
import { useChangeUsername } from '@/entities/profile/profile.query'
import { usernameChangeSchema } from '@/entities/profile/profile.validate'
import { USERNAME_MAX_LENGTH } from '@/shared/constant/auth'
import { SectionBar } from '@/shared/ui/section-bar'
import { TranslatedFieldError } from '@/shared/ui/translated-field-error'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'

export type UsernameChangeWidgetProps = {
    currentUsername: string | null
}

export const UsernameChangeWidget: FC<UsernameChangeWidgetProps> = ({ currentUsername }) => {
    const t = useTranslations('profile.username')
    const [username, setUsername] = useState('')
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()
    const changeUsername = useChangeUsername()

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        const parsed = usernameChangeSchema.safeParse(username)
        if (!parsed.success) {
            setError(parsed.error.issues[0]?.message ?? null)
            return
        }
        setError(null)
        changeUsername.mutate(parsed.data, {
            onSuccess: () => {
                setUsername('')
                router.refresh()
            },
        })
    }

    return (
        <section className='flex flex-col gap-px bg-seam'>
            <SectionBar title={t('title')} description={t('description')} />
            <form className='flex flex-col gap-2 bg-card p-3' onSubmit={handleSubmit} noValidate>
                <label className='text-xs font-medium' htmlFor='username-change'>
                    {t('label')}
                </label>
                <Input
                    id='username-change'
                    className='max-w-sm'
                    maxLength={USERNAME_MAX_LENGTH}
                    placeholder={t('placeholder')}
                    defaultValue={currentUsername ?? ''}
                    value={username}
                    onChange={(event) => {
                        setUsername(event.target.value)
                        if (error !== null) setError(null)
                    }}
                    aria-invalid={error !== null}
                />
                <TranslatedFieldError message={error ?? undefined} />
                <Button className='w-fit' type='submit' disabled={changeUsername.isPending}>
                    {changeUsername.isPending ? t('submitting') : t('submit')}
                </Button>
            </form>
        </section>
    )
}
