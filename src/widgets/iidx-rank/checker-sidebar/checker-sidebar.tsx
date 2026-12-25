'use client'

import type { FC } from 'react'
import { ExternalLink } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Marker } from '@sharpening/core/components/marker'
import { Typography } from '@sharpening/core/components/typography'
import type { CatalogSource } from '@entities/iidx-rank/catalog/catalog.dto'
import { SourceDate } from '@features/iidx-rank/catalog-source-summary/source-date'
import { CheckerRecordsSkeleton } from '@features/iidx-rank/checker-skeleton/checker-records-skeleton'
import { toPercent } from '@shared/lib/math'
import { BarButton } from '@shared/ui/bar-button'
import { CountText } from '@shared/ui/count-text'
import { FactList } from '@shared/ui/fact-list'
import { LabeledProgress } from '@shared/ui/labeled-progress'
import { SectionBar } from '@shared/ui/section-bar'
import { ShellSidebarPortal } from '@widgets/iidx-rank/app-shell/shell-sidebar-portal'

export type CheckerSidebarProps = {
    source: CatalogSource
    chartCount: number
    personalCount: number
    recordedCount: number
    recordsStatus: 'anonymous' | 'pending' | 'error' | 'ready'
    sync?: { isPending: boolean; onSync: () => void }
}

const WEB_URL_PATTERN = /^https?:\/\//

/** Source of the table and progress of the viewer, drawn in the sidebar of the shell. `sync` is for a viewer who may refresh the source. */
export const CheckerSidebar: FC<CheckerSidebarProps> = ({ source, chartCount, personalCount, recordedCount, recordsStatus, sync }) => {
    const t = useTranslations('checker')

    const isSourceReady = source.status === 'ready'
    const hasSourceLink = WEB_URL_PATTERN.test(source.url)

    return (
        <ShellSidebarPortal>
            <div data-slot='checker-sidebar' className='min-w-0 bg-sidebar'>
                <SectionBar
                    variant='rail'
                    title={t('sourceTitle')}
                    meta={<Marker tone={isSourceReady ? 'success' : 'neutral'} label={t(isSourceReady ? 'sourceReady' : 'sourceEmpty')} />}
                />
                <div className='border-b border-border'>
                    <FactList
                        variant='rail'
                        items={[
                            { id: 'updated', label: t('sourceUpdatedAt'), value: <SourceDate value={source.updatedAt} /> },
                            { id: 'fetched', label: t('sourceFetchedAt'), value: <SourceDate value={source.fetchedAt} format='dateTime' /> },
                            { id: 'count', label: t('sourceCount'), value: <CountText value={source.chartCount} /> },
                        ]}
                    />
                </div>
                {hasSourceLink || sync ? (
                    <div className='flex h-9 items-stretch border-b border-border'>
                        {hasSourceLink ? (
                            <BarButton
                                href={source.url}
                                target='_blank'
                                rel='noopener noreferrer'
                                linkComponent='a'
                                label={t('sourceLink')}
                                trailing={<ExternalLink />}
                                line='none'
                                className='flex-1'
                            />
                        ) : null}
                        {sync ? (
                            <BarButton
                                label={t('sourceSync')}
                                isBusy={sync.isPending}
                                busyLabel={t('sourceSyncing')}
                                line={hasSourceLink ? 'start' : 'none'}
                                className='flex-1'
                                onClick={sync.onSync}
                            />
                        ) : null}
                    </div>
                ) : null}
                <SectionBar variant='rail' title={t('summaryTitle')} />
                <div className='border-b border-border p-3.5'>
                    <div className='grid min-h-20 content-start gap-3'>
                        {recordsStatus === 'pending' ? <CheckerRecordsSkeleton /> : null}
                        {recordsStatus === 'ready' ? (
                            <>
                                <Typography variant='muted' className='min-h-8'>
                                    {t('signedInProgress')}
                                </Typography>
                                <LabeledProgress
                                    label={t('completion')}
                                    labelText={t('recordsCount', { recorded: recordedCount, total: chartCount })}
                                    value={recordedCount}
                                    max={chartCount}
                                    valueText={t('completionPercent', { percent: Math.round(toPercent(recordedCount, chartCount)) })}
                                />
                            </>
                        ) : null}
                        {recordsStatus === 'error' ? <Typography variant='muted'>{t('recordLoadErrorDescription')}</Typography> : null}
                        {recordsStatus === 'anonymous' ? <Typography variant='muted'>{t('anonymousProgress')}</Typography> : null}
                    </div>
                </div>
                <FactList variant='rail' items={[{ id: 'personal', label: t('personalCharts'), value: <CountText value={personalCount} /> }]} />
            </div>
        </ShellSidebarPortal>
    )
}
