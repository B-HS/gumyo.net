'use client'

import type { FC } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import { FieldError } from '@sharpening/core/components/field'
import type { AuthFailure } from '@entities/auth/auth-error'
import { useHubSignIn } from '@entities/auth/use-hub-sign-in'
import { SocialSignInButtons, type SocialSignInLabels } from '@features/auth/social-sign-in-buttons'
import { SOCIAL_PROVIDERS } from '@shared/constants/auth'

type RecentSignInDialogProps = {
    open: boolean
    title: string
    description: string
    buttonLabels: SocialSignInLabels
    getFailureMessage: (failure: AuthFailure) => string
    onOpenChange: (isOpen: boolean) => void
    onCloseAutoFocus?: (event: Event) => void
}

/** Asks to go through GitHub or Google again and comes back to this page. */
export const RecentSignInDialog: FC<RecentSignInDialogProps> = ({
    open,
    title,
    description,
    buttonLabels,
    getFailureMessage,
    onOpenChange,
    onCloseAutoFocus,
}) => {
    const { pendingProvider, failure, signIn } = useHubSignIn()

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent data-slot='recent-sign-in-dialog' onCloseAutoFocus={onCloseAutoFocus}>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
                <div className='flex flex-col gap-3 p-4'>
                    <SocialSignInButtons
                        providers={SOCIAL_PROVIDERS}
                        pendingProvider={pendingProvider}
                        labels={buttonLabels}
                        emphasis='outline'
                        layout='columns'
                        onSignIn={(provider) => void signIn({ provider, nextPath: window.location.pathname, isFresh: true })}
                    />
                    <FieldError>{failure && getFailureMessage(failure)}</FieldError>
                </div>
            </DialogContent>
        </Dialog>
    )
}
