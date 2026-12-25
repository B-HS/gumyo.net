import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { AiKeyStatus } from '@entities/trip/ai/ai.type'
import { PageFrame } from '@features/app-shell/page-frame'
import { AiKeyField } from '@features/trip/ai-key-field/ai-key-field'
import { AI_PROVIDERS } from '@shared/trip/constants/ai'

export type AiSettingsWidgetProps = { keys: readonly AiKeyStatus[] }

export const AiSettingsWidget: FC<AiSettingsWidgetProps> = ({ keys }) => {
    const t = useTranslations('ai')

    return (
        <PageFrame title={t('settingsTitle')} description={t('settingsDescription')}>
            <div className='@container/settings'>
                {AI_PROVIDERS.map((provider) => (
                    <AiKeyField key={provider} provider={provider} hint={keys.find((key) => key.provider === provider)?.hint ?? null} />
                ))}
            </div>
        </PageFrame>
    )
}
