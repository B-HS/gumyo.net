'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { useHubSignIn } from '@entities/auth/use-hub-sign-in'
import { AccountHelp } from '@features/iidx-rank/account-help/account-help'
import { HubSignInButtons } from '@features/iidx-rank/auth/hub-sign-in-buttons'
import { LoginMethodRow } from '@features/iidx-rank/login-method-row/login-method-row'
import type { SocialProvider } from '@shared/constants/auth'
import { CONNECT_PATHNAME } from '@shared/iidx-rank/constants/auth'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

type HubLinkOfferProps = { linkedAt: string | null }

/** The GitHub and Google row for somebody who signed in with a password. Linking begins with another sign-in, which ends this one. */
export const HubLinkOffer: FC<HubLinkOfferProps> = ({ linkedAt }) => {
    const [selectedProvider, setSelectedProvider] = useState<SocialProvider | null>(null)

    const t = useTranslations()
    const { pendingProvider, failure, signIn } = useHubSignIn()

    const confirmLink = () => {
        if (selectedProvider) void signIn({ provider: selectedProvider, nextPath: CONNECT_PATHNAME })
    }

    if (linkedAt !== null)
        return (
            <LoginMethodRow
                title={t('account.hubMethod')}
                value={t('account.linkedAt', { date: new Date(linkedAt) })}
                description={<AccountHelp messageKey='linkedHelp' className='text-2xs leading-4' />}
            />
        )

    return (
        <LoginMethodRow title={t('account.hubMethod')} value={t('account.methodUnused')} description={t('account.linkOffer')}>
            <HubSignInButtons messageKey='account.linkWith' pendingProvider={pendingProvider} failure={failure} onSignIn={setSelectedProvider} />
            <ConfirmDialog
                open={selectedProvider !== null}
                title={t('account.linkConfirmTitle')}
                description={t('account.linkConfirmDescription')}
                cancelLabel={t('ui.cancel')}
                confirmLabel={t('account.continue')}
                isDestructive={false}
                onConfirm={confirmLink}
                onOpenChange={() => setSelectedProvider(null)}
            />
        </LoginMethodRow>
    )
}
