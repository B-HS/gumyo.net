'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useEffect, useEffectEvent } from 'react'
import { toast } from 'sonner'
import { findGoogleAccount, hasGmailScopes, readLinkedAccounts } from '@entities/mail/linked-account/linked-account.query'
import { mailboxAccountsQueryOptions } from '@entities/mailbox/mailbox-account.query'
import { useRouter } from '@shared/mail/i18n/navigation'
import { GOOGLE_LINK_RETURN_PARAM } from '@widgets/mail/gmail-connect/google-link-return.constant'
import { useGoogleErrorMessage } from '@widgets/mail/gmail-connect/use-google-error-message'

/**
 * Handles the return from the Google consent screen, which comes back to the settings page with `success` and `email`, with `linked`, or with `error`.
 * Anyone can write these values into a link, so a toast shows only what the account lists confirm, or a fixed sentence.
 */
export const useGmailReturn = () => {
    const t = useTranslations('settings')
    const router = useRouter()
    const queryClient = useQueryClient()
    const getGoogleErrorMessage = useGoogleErrorMessage()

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

    const confirmGoogleLink = async () => {
        const googleAccount = findGoogleAccount(await readLinkedAccounts().catch(() => []))
        if (!googleAccount) return
        if (hasGmailScopes(googleAccount)) toast.success(t('googleLinkSucceeded'))
        else toast.error(t('googleLinkWithoutGmail'))
    }

    const handleReturn = useEffectEvent(() => {
        const params = new URLSearchParams(window.location.search)
        const success = params.get('success')
        const error = params.get('error')
        const isLinked = params.has(GOOGLE_LINK_RETURN_PARAM)
        if (!success && !error && !isLinked) return

        window.history.replaceState({}, '', window.location.pathname)
        if (success === 'true') void openConnectedAccount(params.get('email')?.toLowerCase())
        if (error) toast.error(getGoogleErrorMessage(error))
        else if (isLinked) void confirmGoogleLink()
    })

    useEffect(() => {
        handleReturn()
    }, [])
}
