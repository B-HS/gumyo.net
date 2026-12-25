'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useEffect, useEffectEvent } from 'react'
import { toast } from 'sonner'
import { mailboxAccountsQueryOptions } from '@entities/mailbox/mailbox-account.query'
import { useRouter } from '@shared/mail/i18n/navigation'

/**
 * Handles the return from the Google consent screen, which comes back to the settings page with `success` and `email`, or with `error`.
 * Anyone can write these values into a link, so a toast shows only an address found in the account list, or a fixed sentence.
 */
export const useGmailReturn = () => {
    const t = useTranslations('settings')
    const router = useRouter()
    const queryClient = useQueryClient()

    const openConnectedAccount = async (email: string | undefined) => {
        const accounts = await queryClient.fetchQuery({ ...mailboxAccountsQueryOptions(), staleTime: 0 }).catch(() => [])

        const connectedAccount = accounts.find((account) => account.email.toLowerCase() === email)
        if (connectedAccount) {
            toast.success(t('gmailOAuthConnected', { email: connectedAccount.email }))
            if (connectedAccount.lastSyncAt === null) router.push(`/mail?accountId=${connectedAccount.id}`)
            return
        }

        const unsyncedAccountIds = accounts.filter(({ lastSyncAt }) => lastSyncAt === null).map(({ id }) => id)
        if (unsyncedAccountIds.length > 0) router.push(`/mail?accountId=${Math.max(...unsyncedAccountIds)}`)
    }

    const showError = (code: string) => {
        const messages = new Map([
            ['oauth_denied', t('gmailOAuthDenied')],
            ['MAIL_OAUTH_STATE_INVALID', t('gmailOAuthStateInvalid')],
            ['MAIL_OAUTH_EXCHANGE_FAILED', t('gmailOAuthExchangeFailed')],
            ['UNAUTHORIZED', t('gmailOAuthUnauthorized')],
            ['SERVICE_NOT_CONFIGURED', t('gmailOAuthNotConfigured')],
        ])
        toast.error(messages.get(code) ?? t('gmailOAuthUnknownError'))
    }

    const handleReturn = useEffectEvent(() => {
        const params = new URLSearchParams(window.location.search)
        const success = params.get('success')
        const error = params.get('error')
        if (!success && !error) return

        window.history.replaceState({}, '', window.location.pathname)
        if (success === 'true') void openConnectedAccount(params.get('email')?.toLowerCase())
        if (error) showError(error)
    })

    useEffect(() => {
        handleReturn()
    }, [])
}
