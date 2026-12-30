'use client'

import { ExternalLink } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type SubmitEvent, useEffect, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { createClipApi } from '@entities/memo/clip/clip.api'
import { clipStorage } from '@entities/memo/clip/clip-storage'
import { TOKENS_HREF } from '@features/memo/connect-guide/connect-snippet'
import { isApiError } from '@shared/api/api-error'
import { BusyButton } from '@shared/ui/busy-button'
import { FormField } from '@shared/ui/form-field'
import { PasswordInput } from '@shared/ui/password-input'

const FIELD_ID = 'clipper-token'

/** Takes the token that the clipper saves with. It is tried once before it is kept. */
export const ClipperOptions: FC = () => {
    const [isConnected, setIsConnected] = useState(false)
    const [token, setToken] = useState('')
    const [isChecking, setIsChecking] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const t = useTranslations('memo.clipper')

    useEffect(() => {
        void clipStorage.read().then((kept) => setIsConnected(kept.token !== ''))
    }, [])

    const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        const written = token.trim()
        if (written === '' || isChecking) return
        setIsChecking(true)
        setError(null)
        try {
            await createClipApi(written).listFolders()
            await clipStorage.keepToken(written)
            setToken('')
            setIsConnected(true)
        } catch (failure) {
            setError(isApiError(failure) && failure.code === 'NETWORK' ? t('failed') : t('refused'))
        } finally {
            setIsChecking(false)
        }
    }

    const handleForget = async () => {
        await clipStorage.forgetToken()
        setIsConnected(false)
    }

    return (
        <main data-slot='clipper-options' className='mx-auto flex w-full max-w-lg flex-col gap-5 bg-background px-4 py-10 text-foreground'>
            <h1 className='text-lg leading-snug font-semibold'>{t('title')}</h1>
            <p className='text-xs leading-relaxed text-muted-foreground'>{t('tokenHint')}</p>
            <Button asChild variant='outline' size='sm' className='self-start'>
                <a href={TOKENS_HREF} target='_blank' rel='noreferrer'>
                    <ExternalLink aria-hidden='true' />
                    {t('openTokens')}
                </a>
            </Button>
            {isConnected ? (
                <div className='flex items-center justify-between gap-3 border border-border bg-card px-3 py-2.5'>
                    <p role='status' className='text-xs leading-normal'>
                        {t('connected')}
                    </p>
                    <Button type='button' size='sm' variant='outline' onClick={() => void handleForget()}>
                        {t('disconnect')}
                    </Button>
                </div>
            ) : (
                <form onSubmit={(event) => void handleSubmit(event)} className='flex flex-col gap-4'>
                    <FormField label={t('token')} htmlFor={FIELD_ID} hint={t('tokenKept')} error={error ?? undefined}>
                        <PasswordInput
                            id={FIELD_ID}
                            value={token}
                            autoComplete='off'
                            spellCheck={false}
                            showLabel={t('showToken')}
                            hideLabel={t('hideToken')}
                            onChange={(event) => setToken(event.target.value)}
                        />
                    </FormField>
                    <BusyButton type='submit' isBusy={isChecking} disabled={token.trim() === ''} className='self-start'>
                        {t('connect')}
                    </BusyButton>
                </form>
            )}
        </main>
    )
}
