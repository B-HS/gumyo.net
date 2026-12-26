import { useTranslations } from 'next-intl'
import type { FC } from 'react'

export type AiTokenUsageLineProps = { inputTokens: number; outputTokens: number; cachedInputTokens: number }

export const AiTokenUsageLine: FC<AiTokenUsageLineProps> = ({ inputTokens, outputTokens, cachedInputTokens }) => {
    const t = useTranslations('pages.ai')

    return (
        <p data-slot='ai-token-usage-line' className='text-2xs leading-4 text-muted-foreground tabular-nums'>
            {t('tokenUsage', { input: inputTokens, output: outputTokens, cached: cachedInputTokens })}
        </p>
    )
}
