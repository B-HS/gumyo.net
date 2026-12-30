'use client'

import { useTranslations } from 'next-intl'
import { MAILBOX_ACCOUNT_LIMIT } from '@entities/mailbox/mailbox-connection.schema'
import type { MailAccountFormLabels } from '@features/mail-account-form/mail-account-form-labels.type'

/** Texts of the form that connects a mail account, in the language on screen. */
export const useMailAccountFormLabels = (): MailAccountFormLabels => {
    const t = useTranslations('accountForm')
    const tRoot = useTranslations()

    return {
        service: t('service'),
        provider: { gmail: 'Gmail', naver: t('provider.naver'), daum: t('provider.daum'), imap: t('provider.imap') },
        unavailable: (names) => t('unavailable', { names }),
        field: {
            email: t('field.email'),
            displayName: t('field.displayName'),
            username: t('field.username'),
            password: t('field.password'),
            host: t('field.host'),
            port: t('field.port'),
            tls: t('field.tls'),
        },
        server: { imap: t('server.imap'), smtp: t('server.smtp') },
        optional: t('optional'),
        usernameHint: t('usernameHint'),
        passwordHint: t('passwordHint'),
        tlsOffHint: t('tlsOffHint'),
        showPassword: t('showPassword'),
        hidePassword: t('hidePassword'),
        test: tRoot('common.testConnection'),
        testing: t('testing'),
        testHint: t('testHint'),
        result: {
            title: t('result.title'),
            imap: t('result.imap'),
            smtp: t('result.smtp'),
            success: t('result.success'),
            failure: t('result.failure'),
        },
        submit: tRoot('settings.addAccount'),
        submitting: tRoot('common.saving'),
        cancel: tRoot('ui.cancel'),
        invalid: {
            email: t('invalid.email'),
            password: t('invalid.password'),
            host: t('invalid.host'),
            port: t('invalid.port', { max: String(MAILBOX_ACCOUNT_LIMIT.PORT) }),
            tooLong: (max) => t('invalid.tooLong', { max }),
        },
        refused: {
            email: t('refused.email'),
            displayName: t('refused.displayName'),
            username: t('refused.username'),
            password: t('refused.password'),
            host: t('refused.host'),
            port: t('refused.port'),
        },
        alreadyConnected: tRoot('requestErrors.MAIL_ACCOUNT_ALREADY_EXISTS'),
        testFailed: t('testFailed'),
        saveFailed: t('saveFailed'),
    }
}
