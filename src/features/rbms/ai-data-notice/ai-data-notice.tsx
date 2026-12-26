import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { isAiDataNeed } from '@entities/rbms/ai/ai.schema'

export type AiDataNoticeProps = { need: string }

/** Why there is not enough data to ask the AI. A reason that is not known yet gets a general text. */
export const AiDataNotice: FC<AiDataNoticeProps> = ({ need }) => {
    const t = useTranslations('pages.ai')

    return (
        <p
            data-slot='ai-data-notice'
            role='status'
            className='border border-dashed border-border px-3 py-2.5 text-2xs leading-4 break-keep text-muted-foreground'>
            {t('dataNotice', { reason: isAiDataNeed(need) ? t(`dataNeed.${need}`) : t('dataNeed.fallback') })}
        </p>
    )
}
