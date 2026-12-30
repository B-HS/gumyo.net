'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC, PropsWithChildren } from 'react'
import { aiCredentialsQueryOptions, aiUserSettingQueryOptions } from '@entities/rbms/ai/ai.query-options'
import { selectActiveAiCredential } from '@entities/rbms/ai/select-active-ai-credential'
import { AiPanelStatus } from '@features/rbms/ai/ai-panel-status'
import { AiSetupNotice } from '@features/rbms/ai/ai-setup-notice'

/** Draws its content once the player has a key and a model to ask with. */
export const AiReadyGate: FC<PropsWithChildren> = ({ children }) => {
    const t = useTranslations('ai.readyGate')
    const credentials = useQuery(aiCredentialsQueryOptions())
    const setting = useQuery(aiUserSettingQueryOptions())

    if (credentials.data === undefined || setting.data === undefined)
        return (
            <div className='border-b border-border bg-card p-3.5'>
                <AiPanelStatus
                    query={{
                        isPending: credentials.isPending || setting.isPending,
                        isLoadingError: credentials.isLoadingError || setting.isLoadingError,
                        refetch: () => Promise.all([credentials.refetch(), setting.refetch()]),
                    }}
                    loadingLabel={t('loading')}
                    errorTitle={t('loadError')}
                />
            </div>
        )

    const active = selectActiveAiCredential(credentials.data, setting.data.default_provider)
    if (active === null) return <AiSetupNotice reason='no_key' />

    return active.model ? children : <AiSetupNotice reason='no_model' />
}
