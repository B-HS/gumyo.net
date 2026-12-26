'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { authClient } from '@entities/auth/auth-client'
import { getAccountErrorMessage, isSessionNotFresh } from '@entities/iidx-rank/account/account-error'
import type { HubIdentity, LinkedAccount } from '@entities/iidx-rank/account/account.dto'
import { useUnlinkAccount } from '@entities/iidx-rank/account/account.query'
import { LoginMethodRow } from '@features/iidx-rank/login-method-row/login-method-row'
import { Link } from '@shared/i18n/navigation'
import { CONNECT_PATHNAME } from '@shared/iidx-rank/constants/auth'
import { useIdentityTransition } from '@shared/iidx-rank/hooks/use-identity-transition'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { RecentSignInDialog } from '@widgets/iidx-rank/login-methods/recent-sign-in-dialog'

type HubMethodProps = { hub: HubIdentity; account: LinkedAccount; viewerId: string }

/** The GitHub and Google row for somebody who came from there. An account without a password cannot be unlinked, because nobody could sign in to it. */
export const HubMethod: FC<HubMethodProps> = ({ hub, account, viewerId }) => {
    const [needsRecentSignIn, setNeedsRecentSignIn] = useState(false)

    const t = useTranslations()
    const identityTransition = useIdentityTransition()
    const { refetch: refetchSession } = authClient.useSession()
    const unlinkAccount = useUnlinkAccount(viewerId, hub.mark)

    const unlink = async () => {
        try {
            await unlinkAccount.mutateAsync()
            toast.success(t('account.unlinkSuccess'))
            identityTransition.begin(viewerId)
            void refetchSession()
        } catch (error) {
            if (isSessionNotFresh(error)) {
                setNeedsRecentSignIn(true)
                return
            }
            const { key, values } = getAccountErrorMessage(error)
            toast.error(t(key, values))
        }
    }

    return (
        <LoginMethodRow
            title={t('account.hubMethod')}
            value={`${hub.name} (${hub.email})`}
            description={account.isEmpty ? t('account.emptyDescription') : undefined}>
            {account.isEmpty ? (
                <Button asChild variant='outline' size='sm'>
                    <Link href={CONNECT_PATHNAME}>{t('account.linkSection')}</Link>
                </Button>
            ) : null}
            {account.hasPassword ? (
                <ConfirmDialog
                    trigger={
                        <Button type='button' variant='outline' size='sm'>
                            {t('account.unlink')}
                        </Button>
                    }
                    title={t('account.unlinkConfirmTitle')}
                    description={t('account.unlinkConfirmDescription', { email: account.email ?? '' })}
                    cancelLabel={t('ui.cancel')}
                    confirmLabel={t('account.unlink')}
                    pendingLabel={t('account.unlinking')}
                    onConfirm={unlink}
                />
            ) : null}
            <RecentSignInDialog open={needsRecentSignIn} onOpenChange={setNeedsRecentSignIn} />
        </LoginMethodRow>
    )
}
