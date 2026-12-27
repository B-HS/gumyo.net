'use client'

import type { FC } from 'react'
import { renewConsentAction } from '@entities/trip/auth/welcome.action'
import { ConsentForm } from '@features/trip/auth/consent-form'
import { PRIVACY_VERSION, TERMS_VERSION } from '@shared/trip/constants/legal'
import { useWelcomeMutation } from '@widgets/trip/auth/use-welcome-mutation'
import type { WelcomeWidgetProps } from '@widgets/trip/auth/welcome-widget'

export const ConsentWidget: FC<WelcomeWidgetProps> = ({ nextPath }) => {
    const { errorMessage, isPending, send } = useWelcomeMutation({
        nextPath,
        action: () => renewConsentAction({ termsVersion: TERMS_VERSION, privacyVersion: PRIVACY_VERSION }),
    })

    return <ConsentForm errorMessage={errorMessage} isPending={isPending} onSubmit={() => send()} />
}
