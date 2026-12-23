'use client'

import { useId } from 'react'
import { GithubLogoIcon, GoogleLogoIcon } from '@phosphor-icons/react'
import { Button } from '@sharpening/core/components/button'
import { signIn } from '@entities/auth/auth-client'
import { useT } from '@shared/provider/i18n-provider'

const LoginForm = () => {
    const { t } = useT()
    const headingId = useId()

    const getCallbackURL = () => `${window.location.origin}/storage`

    const handleGithub = () => signIn.social({ provider: 'github', callbackURL: getCallbackURL() })
    const handleGoogle = () => signIn.social({ provider: 'google', callbackURL: getCallbackURL() })

    return (
        <section aria-labelledby={headingId} className='w-full max-w-sm border border-border bg-card'>
            <div className='flex h-10 items-center border-b border-border px-4'>
                <h1 id={headingId} className='text-sm font-semibold'>
                    {t.login}
                </h1>
            </div>
            <div className='flex flex-col gap-3 p-4'>
                <p className='text-xs text-muted-foreground'>{t.loginSubtitle}</p>
                <Button variant='outline' size='lg' className='w-full' onClick={handleGithub}>
                    <GithubLogoIcon aria-hidden='true' />
                    GitHub
                </Button>
                <Button variant='outline' size='lg' className='w-full' onClick={handleGoogle}>
                    <GoogleLogoIcon aria-hidden='true' />
                    Google
                </Button>
            </div>
        </section>
    )
}

export { LoginForm }
