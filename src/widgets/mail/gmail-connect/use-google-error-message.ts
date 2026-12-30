'use client'

import { useTranslations } from 'next-intl'
import { createGoogleLinkMessages } from '@entities/auth/create-google-link-messages'
import { useMailErrorMessage } from '@shared/mail/hooks/use-mail-error-message'

/** Returns the function that picks a fixed sentence for the code with which the hub refuses to link a Google account or to connect Gmail. */
export const useGoogleErrorMessage = () => {
    const t = useTranslations('settings')
    const getMailErrorMessage = useMailErrorMessage()

    return (code: string) => {
        const messages = new Map([
            ...Object.entries(
                createGoogleLinkMessages({
                    cancelled: t('gmailOAuthDenied'),
                    expired: t('gmailOAuthStateInvalid'),
                    refused: t('gmailOAuthExchangeFailed'),
                    notConfigured: t('gmailOAuthNotConfigured'),
                    emailMismatch: t('googleLinkEmailMismatch'),
                    otherUser: t('googleLinkOtherUser'),
                    unverified: t('googleLinkUnverified'),
                }),
            ),
            ['oauth_denied', t('gmailOAuthDenied')],
            ['MAIL_OAUTH_STATE_INVALID', t('gmailOAuthStateInvalid')],
            ['MAIL_OAUTH_EXCHANGE_FAILED', t('gmailOAuthExchangeFailed')],
            ['MAIL_OAUTH_ACCOUNT_TAKEN', t('gmailOAuthAccountTaken')],
            ['server_error', t('gmailOAuthExchangeFailed')],
            ['temporarily_unavailable', t('gmailOAuthExchangeFailed')],
            ['UNAUTHORIZED', t('gmailOAuthUnauthorized')],
            ['SERVICE_NOT_CONFIGURED', t('gmailOAuthNotConfigured')],
            ['RATE_LIMITED', t('googleLinkRateLimited')],
            ['RATE_LIMIT_EXCEEDED', t('googleLinkRateLimited')],
            ['NETWORK', t('googleLinkNetworkError')],
        ])
        return messages.get(code) ?? getMailErrorMessage({ code, message: null }) ?? t('gmailOAuthUnknownError')
    }
}
