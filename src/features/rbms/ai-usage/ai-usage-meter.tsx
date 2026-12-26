import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { formatCount } from '@shared/ui/format-count'
import { LabeledProgress } from '@shared/ui/labeled-progress'

export type AiUsageMeterProps = {
    label: string
    used: number
    /** `null` means that there is no limit. Only the amount is written then. */
    limit: number | null
    unit: string
}

export const AiUsageMeter: FC<AiUsageMeterProps> = ({ label, used, limit, unit }) => {
    const t = useTranslations('pages.ai.usageMeter')

    if (limit === null)
        return (
            <div data-slot='ai-usage-meter' className='flex min-w-0 items-baseline justify-between gap-2.5 text-2xs leading-4'>
                <span className='min-w-0 truncate text-muted-foreground'>{label}</span>
                <span className='shrink-0 tabular-nums'>{t('unlimited', { used, unit })}</span>
            </div>
        )

    return (
        <LabeledProgress
            label={t('rate', { label })}
            labelText={label}
            value={used}
            max={limit}
            valueText={`${formatCount(used)} / ${formatCount(limit)} ${unit}`}
            tone={used >= limit ? 'warning' : 'default'}
        />
    )
}
