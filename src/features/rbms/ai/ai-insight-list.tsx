import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { AiInsight } from '@entities/rbms/ai/ai.schema'

export type AiInsightListProps = { label: string; insights: readonly AiInsight[] }

export const AiInsightList: FC<AiInsightListProps> = ({ label, insights }) => {
    const t = useTranslations('pages.ai.insightTone')

    return (
        <ul aria-label={label} className='flex flex-col divide-y divide-border border border-border empty:hidden'>
            {insights.map(({ key, title, body, tone }) => (
                <li key={`${key}-${title}`} className='flex flex-col gap-1 px-3 py-2'>
                    <span className='flex flex-wrap items-center gap-2 text-xs font-medium'>
                        <Badge variant={tone === 'weakness' ? 'destructive' : 'outline'}>{t(tone)}</Badge>
                        <span className='min-w-0 wrap-anywhere'>{title}</span>
                    </span>
                    <p className='text-xs leading-5 break-keep text-muted-foreground'>{body}</p>
                </li>
            ))}
        </ul>
    )
}
