'use client'

import { ChevronDown } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { LampDistribution } from '@features/rbms/lamp/lamp-distribution'
import { type LampCount, LampStackBar } from '@features/rbms/lamp/lamp-stack-bar'
import { BarButton } from '@shared/ui/bar-button'
import { PercentText } from '@shared/ui/percent-text'
import { RatioText } from '@shared/ui/ratio-text'
import { Section } from '@shared/ui/section'

type LampProgress = { lamps: readonly LampCount[]; played: number; total: number }

export type TableProgressPanelProps = LampProgress & { levels: readonly (LampProgress & { key: string; label: string })[] }

/** Lamps of the signed-in player in a whole table, and in each level once it is opened. */
export const TableProgressPanel: FC<TableProgressPanelProps> = ({ lamps, played, total, levels }) => {
    const [isDetailOpen, setIsDetailOpen] = useState(false)
    const t = useTranslations('pages.table.progress')
    const detailId = useId()

    return (
        <Section
            title={t('title')}
            meta={
                <>
                    <RatioText value={played} total={total} />
                    <PercentText value={played} total={total} />
                </>
            }
            end={
                <BarButton
                    label={isDetailOpen ? t('collapse') : t('byLevel')}
                    trailing={<ChevronDown className={cn('transition-transform', !isDetailOpen && '-rotate-90')} />}
                    aria-expanded={isDetailOpen}
                    aria-controls={detailId}
                    onClick={() => setIsDetailOpen(!isDetailOpen)}
                />
            }
            contentClassName='p-3.5'>
            {isDetailOpen ? null : <LampStackBar lamps={lamps} />}
            <div id={detailId} hidden={!isDetailOpen} className={cn(isDetailOpen && 'flex flex-col gap-3 md:flex-row md:gap-6')}>
                <div className='md:w-72 md:shrink-0'>
                    <LampDistribution lamps={lamps} played={played} total={total} playedLabel={t('playedSongs')} />
                </div>
                <ul
                    aria-label={t('lampByLevel')}
                    className='grid min-w-0 flex-1 grid-cols-1 content-start gap-x-4 gap-y-0.5 sm:grid-cols-2 xl:grid-cols-3'>
                    {levels.map((level) => (
                        <li key={level.key} className='flex h-6 min-w-0 items-center gap-2 text-xs'>
                            <span className='max-w-24 min-w-10 shrink-0 truncate leading-normal font-medium tabular-nums'>{level.label}</span>
                            <LampStackBar lamps={level.lamps} className='h-2.5 flex-1' />
                            <RatioText value={level.played} total={level.total} className='w-14 text-end' />
                        </li>
                    ))}
                </ul>
            </div>
        </Section>
    )
}
