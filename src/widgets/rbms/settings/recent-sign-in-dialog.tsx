'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { FieldError } from '@sharpening/core/components/field'
import { useHubSignIn } from '@entities/auth/use-hub-sign-in'
import { SocialSignInButtons } from '@features/auth/social-sign-in-buttons'
import type { SocialProvider } from '@shared/constants/auth'

type RecentSignInDialogProps = { open: boolean; onOpenChange: (isOpen: boolean) => void; onCloseAutoFocus: (event: Event) => void }

const PROVIDERS = ['github', 'google'] as const satisfies readonly SocialProvider[]
const PROVIDER_NAME = { github: 'GitHub', google: 'Google' } as const satisfies Record<SocialProvider, string>

/** Asks to go through GitHub or Google again and comes back to this page. */
export const RecentSignInDialog: FC<RecentSignInDialogProps> = ({ open, onOpenChange, onCloseAutoFocus }) => {
    const t = useTranslations('settings.recentSignIn')
    const { pendingProvider, failure, signIn } = useHubSignIn()

    const handleSignIn = (selected: string) => {
        const provider = PROVIDERS.find((candidate) => candidate === selected)
        if (provider) void signIn({ provider, nextPath: window.location.pathname, isFresh: true })
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent data-slot='recent-sign-in-dialog' onCloseAutoFocus={onCloseAutoFocus}>
                <DialogHeader>
                    <DialogTitle>{t('title')}</DialogTitle>
                    <DialogDescription>{t('description')}</DialogDescription>
                </DialogHeader>
                <div className='flex flex-col gap-3 p-4'>
                    <SocialSignInButtons
                        providers={PROVIDERS}
                        pendingProvider={pendingProvider}
                        labels={{
                            providers: {
                                github: t('continueWith', { provider: PROVIDER_NAME.github }),
                                google: t('continueWith', { provider: PROVIDER_NAME.google }),
                            },
                            pending: t('redirecting'),
                        }}
                        emphasis='outline'
                        layout='columns'
                        onSignIn={handleSignIn}
                    />
                    <FieldError>{failure && t('failed')}</FieldError>
                </div>
            </DialogContent>
        </Dialog>
    )
}
