'use client'

import type { FC } from 'react'
import { welcomeAction } from '@entities/trip/auth/welcome.action'
import type { WelcomeFormValues } from '@entities/trip/auth/welcome.validate'
import { WelcomeForm } from '@features/trip/auth/welcome-form'
import { PRIVACY_VERSION, TERMS_VERSION } from '@shared/trip/constants/legal'
import { useWelcomeMutation } from '@widgets/trip/auth/use-welcome-mutation'

export type WelcomeWidgetProps = {
    /** Public path with its locale prefix, already checked with `resolveNextPath`. */
    nextPath: string
}

export const WelcomeWidget: FC<WelcomeWidgetProps> = ({ nextPath }) => {
    const { errorMessage, isPending, send } = useWelcomeMutation({
        nextPath,
        action: ({ username }: WelcomeFormValues) => welcomeAction({ username, termsVersion: TERMS_VERSION, privacyVersion: PRIVACY_VERSION }),
    })

    return <WelcomeForm errorMessage={errorMessage} isPending={isPending} onSubmit={(values) => send(values)} />
}
