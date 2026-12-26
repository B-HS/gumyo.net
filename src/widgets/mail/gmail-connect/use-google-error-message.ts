'use client'

import { useTranslations } from 'next-intl'
import { useMailErrorMessage } from '@shared/mail/hooks/use-mail-error-message'

/** Returns the function that picks a fixed sentence for the code with which the hub refuses to link a Google account or to connect Gmail. */
export const useGoogleErrorMessage = () => {
    const t = useTranslations('settings')
    const getMailErrorMessage = useMailErrorMessage()

    return (code: string) => {
        const messages = new Map([
            ['oauth_denied', t('gmailOAuthDenied')],
            ['access_denied', t('gmailOAuthDenied')],
            ['MAIL_OAUTH_STATE_INVALID', t('gmailOAuthStateInvalid')],
            ['state_mismatch', t('gmailOAuthStateInvalid')],
            ['MAIL_OAUTH_EXCHANGE_FAILED', t('gmailOAuthExchangeFailed')],
            ['MAIL_OAUTH_ACCOUNT_TAKEN', t('gmailOAuthAccountTaken')],
            ['no_code', t('gmailOAuthExchangeFailed')],
            ['invalid_code', t('gmailOAuthExchangeFailed')],
            ['unable_to_get_user_info', t('gmailOAuthExchangeFailed')],
            ['server_error', t('gmailOAuthExchangeFailed')],
            ['temporarily_unavailable', t('gmailOAuthExchangeFailed')],
            ['UNAUTHORIZED', t('gmailOAuthUnauthorized')],
            ['SERVICE_NOT_CONFIGURED', t('gmailOAuthNotConfigured')],
            ['PROVIDER_NOT_FOUND', t('gmailOAuthNotConfigured')],
            ['oauth_provider_not_found', t('gmailOAuthNotConfigured')],
            ["email_doesn't_match", t('googleLinkEmailMismatch')],
            ['account_already_linked_to_different_user', t('googleLinkOtherUser')],
            ['unable_to_link_account', t('googleLinkUnverified')],
            ['RATE_LIMITED', t('googleLinkRateLimited')],
            ['RATE_LIMIT_EXCEEDED', t('googleLinkRateLimited')],
            ['NETWORK', t('googleLinkNetworkError')],
        ])
        return messages.get(code) ?? getMailErrorMessage({ code, message: null }) ?? t('gmailOAuthUnknownError')
    }
}
