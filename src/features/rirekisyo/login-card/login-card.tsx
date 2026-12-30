'use client'

import { TriangleAlert } from 'lucide-react'
import type { FC } from 'react'
import { Card, CardContent, CardDescription, CardHeader } from '@sharpening/core/components/card'
import { SocialSignInButtons } from '@features/auth/social-sign-in-buttons'
import { SOCIAL_PROVIDERS, type SocialProvider } from '@shared/constants/auth'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { ActionAlert } from '@shared/ui/action-alert'

type LoginCardProps = {
    title: string
    pendingProvider: SocialProvider | null
    errorMessage: string | null
    onSignIn: (provider: SocialProvider) => void
}

const { description, providers, pending, failed } = RIREKISYO_MESSAGES.login

export const LoginCard: FC<LoginCardProps> = ({ title, pendingProvider, errorMessage, onSignIn }) => (
    <Card className='w-full max-w-sm'>
        <CardHeader className='border-b-0 px-5 pt-4 pb-0 text-center'>
            <h1 className='text-2xl leading-snug font-semibold tracking-tight'>{title}</h1>
            <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className='flex flex-col gap-3 px-5 py-4'>
            {errorMessage === null ? null : <ActionAlert variant='destructive' icon={<TriangleAlert />} title={failed} description={errorMessage} />}
            <SocialSignInButtons
                providers={SOCIAL_PROVIDERS}
                pendingProvider={pendingProvider}
                labels={{ providers, pending }}
                emphasis='outline'
                layout='stack'
                onSignIn={onSignIn}
            />
        </CardContent>
    </Card>
)
