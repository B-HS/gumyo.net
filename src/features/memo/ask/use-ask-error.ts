'use client'

import { useTranslations } from 'next-intl'
import { LOCAL_REFUSED_CODE, LOCAL_UNREACHABLE_CODE } from '@entities/memo/ask/local-model'
import { getErrorMessage } from '@shared/api/api-error'
import { STREAM_INTERRUPTED_CODE } from '@shared/api/event-stream'

/** Says why a question or a connection to an AI failed. What a provider says about its refusal goes along. */
export const useAskError = () => {
    const t = useTranslations('memo')

    return (error: unknown) =>
        getErrorMessage(
            error,
            {
                NETWORK: t('askOffline'),
                RATE_LIMITED: t('askTooMany'),
                SERVICE_UNAVAILABLE: t('askOffline'),
                VALIDATION_ERROR: t('askRefused'),
                AI_PROVIDER_NEEDS_REAUTH: t('aiNeedsKey'),
                AI_PROVIDER_NOT_FOUND: t('aiNeedsKey'),
                AI_CREDENTIALS_INVALID: t('aiKeyRefused'),
                MEMO_LIMIT_REACHED: t('askFull'),
                [STREAM_INTERRUPTED_CODE]: t('askInterrupted'),
                [LOCAL_UNREACHABLE_CODE]: t('aiLocalUnreachable'),
                [LOCAL_REFUSED_CODE]: t('aiLocalRefused'),
            },
            t('askFailed'),
        )
}
