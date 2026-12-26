'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { aiCredentialsQueryOptions, aiUserSettingQueryOptions } from '@entities/rbms/ai/ai.query-options'
import { AI_PROVIDERS } from '@entities/rbms/ai/ai.schema'
import { selectActiveAiCredential } from '@entities/rbms/ai/select-active-ai-credential'
import { AiProviderNotice } from '@features/rbms/ai-settings/ai-provider-notice'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { Section } from '@shared/ui/section'
import { AiProviderCard } from '@widgets/rbms/settings/ai-provider-card'
import { SettingsLoadError } from '@widgets/rbms/settings/settings-load-error'

export const AiCredentialPanel: FC = () => {
    const t = useTranslations('settings.credentialPanel')
    const { data: credentials, isError, isFetching, refetch } = useQuery(aiCredentialsQueryOptions())
    const { data: setting } = useQuery(aiUserSettingQueryOptions())

    const activeProvider = credentials && selectActiveAiCredential(credentials, setting?.default_provider ?? null)?.provider

    const renderContent = () => {
        if (credentials)
            return AI_PROVIDERS.map((provider) => (
                <AiProviderCard
                    key={provider}
                    provider={provider}
                    credential={credentials.find((credential) => credential.provider === provider)}
                    isActive={provider === activeProvider}
                />
            ))

        if (isError) return <SettingsLoadError title={t('loadError')} isRetrying={isFetching} onRetry={refetch} />
        return <ListSkeleton label={t('loading')} count={AI_PROVIDERS.length} variant='double' hasClosingLine={false} />
    }

    return (
        <Section title={t('title')} foot={<SectionFootnote>{t('footnote')}</SectionFootnote>}>
            <div className='border-b border-border p-3.5'>
                <AiProviderNotice />
            </div>
            {renderContent()}
        </Section>
    )
}
