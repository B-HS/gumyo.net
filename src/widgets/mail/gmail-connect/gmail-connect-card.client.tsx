'use client'

import { useQuery } from '@tanstack/react-query'
import { RotateCw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { toast } from 'sonner'
import { Badge } from '@sharpening/core/components/badge'
import { useViewer } from '@entities/auth/session.query'
import { useLinkGoogle } from '@entities/auth/use-link-google'
import { findGoogleAccount, hasGmailScopes, linkedAccountsQueryOptions } from '@entities/mail/linked-account/linked-account.query'
import { mailboxAccountsQueryOptions, useCreateMailboxAccount } from '@entities/mailbox/mailbox-account.query'
import { isApiError } from '@shared/api/api-error'
import { useMailErrorMessage } from '@shared/mail/hooks/use-mail-error-message'
import { useRouter } from '@shared/mail/i18n/navigation'
import { BusyButton } from '@shared/ui/busy-button'
import { GOOGLE_LINK_RETURN_SEARCH } from '@widgets/mail/gmail-connect/google-link-return.constant'
import { useGoogleErrorMessage } from '@widgets/mail/gmail-connect/use-google-error-message'

/** Shows whether a Google account is linked to the signed-in user, and the next step until Gmail is connected. */
export const GmailConnectCard: FC = () => {
    const t = useTranslations()
    const router = useRouter()
    const { user } = useViewer()
    const { data: linkedAccounts, isFetched, isFetching, refetch } = useQuery(linkedAccountsQueryOptions(user?.id))
    const { data: accounts } = useQuery(mailboxAccountsQueryOptions())
    const { mutate: createAccount, isPending } = useCreateMailboxAccount()
    const getGoogleErrorMessage = useGoogleErrorMessage()
    const getMailErrorMessage = useMailErrorMessage()
    const { isLinking, linkGoogle } = useLinkGoogle({
        getCallbackPath: () => `${window.location.pathname}${GOOGLE_LINK_RETURN_SEARCH}`,
        getErrorPath: () => window.location.pathname,
        onError: (error) => toast.error(isApiError(error) ? getGoogleErrorMessage(error.code) : t('settings.gmailOAuthUnknownError')),
    })

    if (user === null || !isFetched) return null

    const googleAccount = findGoogleAccount(linkedAccounts ?? [])
    const isGmailAllowed = googleAccount !== undefined && hasGmailScopes(googleAccount)
    const canConnectGmail = googleAccount !== undefined && accounts?.every(({ provider }) => provider !== 'gmail') === true

    const handleConnect = (betterAuthAccountId: string) =>
        createAccount(
            { provider: 'gmail', email: user.email, betterAuthAccountId },
            {
                onSuccess: ({ id }) => {
                    toast.success(t('settings.gmailConnected'))
                    router.push(`/mail?accountId=${id}`)
                },
                onError: (error) => toast.error((isApiError(error) ? getMailErrorMessage(error) : null) ?? t('common.error')),
            },
        )

    const getStatus = () => {
        if (linkedAccounts === undefined) {
            return { label: t('settings.googleUnknown'), variant: 'destructive', description: t('settings.googleUnknownDesc') } as const
        }
        if (googleAccount === undefined) {
            return {
                label: t('settings.googleNotLinked'),
                variant: 'outline',
                description: t('settings.googleNotLinkedDesc', { email: user.email }),
            } as const
        }
        if (!isGmailAllowed) {
            return {
                label: t('settings.googlePermissionMissing'),
                variant: 'warning',
                description: t('settings.googlePermissionMissingDesc', { email: user.email }),
            } as const
        }
        return {
            label: t('settings.googleLinked'),
            variant: 'success',
            description: canConnectGmail ? t('settings.connectGmailDesc') : t('settings.googleLinkedDesc'),
        } as const
    }
    const { label, variant, description } = getStatus()

    return (
        <div className='flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between'>
            <div className='flex min-w-0 flex-col gap-1'>
                <div className='flex items-center gap-1.5'>
                    <p className='text-xs font-medium text-foreground'>{t('settings.googleAccount')}</p>
                    <Badge variant={variant}>{label}</Badge>
                </div>
                <p className='text-2xs wrap-anywhere text-muted-foreground'>{description}</p>
            </div>
            <div className='flex shrink-0 flex-wrap gap-2'>
                {linkedAccounts === undefined ? (
                    <BusyButton
                        type='button'
                        variant='outline'
                        isBusy={isFetching}
                        busyLabel={t('common.loading')}
                        icon={<RotateCw aria-hidden='true' />}
                        onClick={() => void refetch()}>
                        {t('mail.retry')}
                    </BusyButton>
                ) : null}
                {linkedAccounts !== undefined && !isGmailAllowed ? (
                    <BusyButton type='button' isBusy={isLinking} busyLabel={t('common.loading')} onClick={() => linkGoogle(user.email)}>
                        {googleAccount === undefined ? t('settings.linkGoogle') : t('settings.allowGmail')}
                    </BusyButton>
                ) : null}
                {canConnectGmail ? (
                    <BusyButton
                        type='button'
                        variant={isGmailAllowed ? 'default' : 'outline'}
                        isBusy={isPending}
                        busyLabel={t('common.loading')}
                        onClick={() => handleConnect(googleAccount.id)}>
                        {t('settings.connectGmail')}
                    </BusyButton>
                ) : null}
            </div>
        </div>
    )
}
