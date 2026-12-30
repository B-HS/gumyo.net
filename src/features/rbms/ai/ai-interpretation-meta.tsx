import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { AiInterpretationMeta as AiInterpretationMetaData } from '@entities/rbms/ai/ai.schema'
import { AiTokenUsageLine } from '@features/rbms/ai-usage/ai-token-usage-line'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { AI_PROVIDER_LABEL } from '@shared/constants/ai-provider'

type AiInterpretationMetaProps = { meta: AiInterpretationMetaData }

/** Which model wrote an answer, when, and what it cost. */
export const AiInterpretationMeta: FC<AiInterpretationMetaProps> = ({ meta: { provider, model, created_at, cached, is_current, usage } }) => {
    const t = useTranslations('pages.ai.interpretationMeta')

    return (
        <div data-slot='ai-interpretation-meta' className='flex flex-wrap items-center gap-2'>
            <span className='text-2xs leading-4 text-muted-foreground'>
                {AI_PROVIDER_LABEL[provider]} · <code className='font-mono wrap-anywhere'>{model}</code> · <EpochTime value={created_at} />
            </span>
            {cached ? <Badge variant='outline'>{t('cached')}</Badge> : null}
            {is_current ? null : <Badge variant='secondary'>{t('stale')}</Badge>}
            <AiTokenUsageLine {...usage} />
        </div>
    )
}
