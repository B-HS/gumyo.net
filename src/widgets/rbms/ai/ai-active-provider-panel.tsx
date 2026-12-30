'use client'

import { useQuery } from '@tanstack/react-query'
import { Settings } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { aiCredentialsQueryOptions, aiUsageQueryOptions, aiUserSettingQueryOptions } from '@entities/rbms/ai/ai.query-options'
import { selectActiveAiCredential } from '@entities/rbms/ai/select-active-ai-credential'
import { AiUsageMeter } from '@features/rbms/ai-usage/ai-usage-meter'
import { AiPanelStatus } from '@features/rbms/ai/ai-panel-status'
import { AI_PROVIDER_LABEL } from '@shared/constants/ai-provider'
import { Link } from '@shared/i18n/navigation'
import { AI_SETTINGS_PATH } from '@shared/rbms/constants/route'
import { BarButton } from '@shared/ui/bar-button'
import { Section } from '@shared/ui/section'

/** The provider and the model that the next question goes to, and how many calls are left today. */
export const AiActiveProviderPanel: FC = () => {
    const t = useTranslations()
    const { data: credentials = [] } = useQuery(aiCredentialsQueryOptions())
    const { data: setting } = useQuery(aiUserSettingQueryOptions())
    const usage = useQuery(aiUsageQueryOptions())
    const active = selectActiveAiCredential(credentials, setting?.default_provider ?? null)

    return (
        <Section
            title={t('ai.activeProvider.title')}
            end={<BarButton label={t('ai.activeProvider.settingsLink')} icon={<Settings />} href={AI_SETTINGS_PATH} linkComponent={Link} />}
            contentClassName='gap-3 p-3.5'>
            {active === null ? null : (
                <p className='text-xs leading-5'>
                    {AI_PROVIDER_LABEL[active.provider]} ·{' '}
                    <code className='font-mono wrap-anywhere'>{active.model ?? t('ai.activeProvider.modelNotSelected')}</code>
                </p>
            )}
            <AiPanelStatus query={usage} loadingLabel={t('settings.usagePanel.loading')} errorTitle={t('settings.usagePanel.loadError')} />
            {usage.data === undefined ? null : (
                <div className='max-w-xl'>
                    <AiUsageMeter
                        label={t('ai.activeProvider.todayCalls')}
                        used={usage.data.today.calls}
                        limit={usage.data.limits.daily_calls}
                        unit={t('ai.activeProvider.callsUnit')}
                    />
                </div>
            )}
        </Section>
    )
}
