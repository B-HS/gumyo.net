'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { myDansQueryOptions } from '@entities/rbms/dan/dan.query-options'
import { Link } from '@shared/i18n/navigation'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { Section } from '@shared/ui/section'
import { DanSystemCard } from '@widgets/rbms/settings/dan-system-card'
import { SettingsLoadError } from '@widgets/rbms/settings/settings-load-error'

type DanPanelProps = { playerId: string }

const COURSES_PATH = '/courses'
const SKELETON_ROW_COUNT = 4
const ELIGIBILITY_RULES = ['cleared', 'stages', 'constraints', 'exclusions', 'assisted', 'stageRecords', 'gaugeMode'] as const

export const DanPanel: FC<DanPanelProps> = ({ playerId }) => {
    const t = useTranslations('settings.danPanel')
    const { data, isError, isFetching, refetch } = useQuery(myDansQueryOptions())

    if (!data)
        return (
            <Section title={t('title')}>
                {isError ? (
                    <SettingsLoadError title={t('loadError')} isRetrying={isFetching} onRetry={refetch} />
                ) : (
                    <ListSkeleton label={t('loading')} count={SKELETON_ROW_COUNT} hasClosingLine={false} />
                )}
            </Section>
        )

    const hasAcquired = data.systems.some(({ acquired }) => acquired.length > 0)

    return (
        <>
            <Section title={t('title')} contentClassName='gap-2 p-3.5'>
                <p className='text-xs leading-relaxed'>{t('intro')}</p>
                {!hasAcquired && (
                    <p className='text-xs leading-relaxed font-medium'>
                        {t.rich('noneAcquired', {
                            link: (chunks) => (
                                <Link href={COURSES_PATH} className='underline underline-offset-2'>
                                    {chunks}
                                </Link>
                            ),
                        })}
                    </p>
                )}
                <ul aria-label={t('rulesLabel')} className='flex list-disc flex-col gap-0.5 ps-4 text-2xs leading-4 text-muted-foreground'>
                    {ELIGIBILITY_RULES.map((rule) => (
                        <li key={rule}>{t(`rules.${rule}`)}</li>
                    ))}
                </ul>
            </Section>
            {data.systems.map((system) => (
                <DanSystemCard key={system.system} system={system} playerId={playerId} />
            ))}
        </>
    )
}
