import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import type { ProfileRecord } from '@entities/iidx-rank/profile/profile.dto'
import { CountText } from '@shared/ui/count-text'
import { EmptyState } from '@shared/ui/empty-state'
import { LabeledProgress } from '@shared/ui/labeled-progress'
import { SectionBar } from '@shared/ui/section-bar'

export type ProfileLampSummaryProps = {
    items: readonly { lamp: ProfileRecord['lamp']; count: number }[]
    total: number
}

export const ProfileLampSummary: FC<ProfileLampSummaryProps> = ({ items, total }) => {
    const titleId = useId()
    const t = useTranslations()

    return (
        <section aria-labelledby={titleId} className='min-w-0 border-b border-border bg-card'>
            <SectionBar headingTag='h3' titleId={titleId} title={t('profile.lampSummaryTitle')} />
            {total === 0 ? (
                <EmptyState size='section' title={t('profile.lampSummaryEmpty')} />
            ) : (
                <ul className='grid min-w-0 gap-3 p-3.5'>
                    {items.map(({ lamp, count }) => (
                        <li key={lamp} className='min-w-0'>
                            <LabeledProgress label={t(`lamp.${lamp}`)} value={count} max={total} valueText={<CountText value={count} />} />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}
