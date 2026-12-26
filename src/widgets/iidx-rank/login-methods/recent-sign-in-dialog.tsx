'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { useHubSignIn } from '@entities/iidx-rank/auth/use-hub-sign-in'
import { HubSignInButtons } from '@features/iidx-rank/auth/hub-sign-in-buttons'

type RecentSignInDialogProps = { open: boolean; onOpenChange: (isOpen: boolean) => void }

/** Asks to visit GitHub or Google again and comes back to this page. */
export const RecentSignInDialog: FC<RecentSignInDialogProps> = ({ open, onOpenChange }) => {
    const t = useTranslations('account')
    const { pendingProvider, failure, signIn } = useHubSignIn()

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('recentSignInTitle')}</DialogTitle>
                    <DialogDescription>{t('recentSignInDescription')}</DialogDescription>
                </DialogHeader>
                <div className='p-4'>
                    <HubSignInButtons
                        messageKey='auth.socialContinue'
                        pendingProvider={pendingProvider}
                        failure={failure}
                        onSignIn={(provider) => void signIn(provider, { nextPath: window.location.pathname, isFresh: true })}
                    />
                </div>
            </DialogContent>
        </Dialog>
    )
}
