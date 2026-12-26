'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { useInterpretAiWeekly } from '@entities/rbms/ai-weekly/ai-weekly.query'
import { aiWeeklyQueryOptions } from '@entities/rbms/ai-weekly/ai-weekly.query-options'
import type { AiWeekly } from '@entities/rbms/ai-weekly/ai-weekly.schema'
import { AiDataNotice } from '@features/rbms/ai-data-notice/ai-data-notice'
import { AiInsightList } from '@features/rbms/ai/ai-insight-list'
import { AiInterpretSection } from '@features/rbms/ai/ai-interpret-section'
import { AiPanelStatus } from '@features/rbms/ai/ai-panel-status'
import { AiSubsection } from '@features/rbms/ai/ai-subsection'
import { formatAiRatio } from '@features/rbms/ai/format-ai-value'
import { DataTable, type DataTableColumn } from '@features/rbms/data-table/data-table'
import { LampLabel } from '@features/rbms/lamp/lamp-label'
import { ScratchAutoBadge } from '@features/rbms/scratch-auto/scratch-auto-badge'
import { useAiWeaknessLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { formatAiWeaknessValue } from '@shared/rbms/lib/ai-weakness-key'
import { formatCount } from '@shared/ui/format-count'
import { Section } from '@shared/ui/section'

const WEEK_MS = 7 * 86_400_000
const ISO_DATE_LENGTH = 10

const COUNT_ROWS = [
    { key: 'plays', labelKey: 'plays' },
    { key: 'charts', labelKey: 'charts' },
    { key: 'active_days', labelKey: 'activeDays' },
    { key: 'first_plays', labelKey: 'firstPlays' },
    { key: 'lamp_ups', labelKey: 'lampUps' },
    { key: 'new_clears', labelKey: 'newClears' },
    { key: 'ex_ups', labelKey: 'exUps' },
] as const satisfies readonly { key: keyof AiWeekly['totals']; labelKey: string }[]

type TotalRow = { key: string; label: string; current: string; previous: string }
type FocusRow = NonNullable<AiWeekly['focus']>[number]

const shiftWeek = (start: string, weeks: number) =>
    new Date(Date.parse(`${start}T00:00:00.000Z`) + weeks * WEEK_MS).toISOString().slice(0, ISO_DATE_LENGTH)

/** One week next to the week before it. The weeks of the server start on a Monday in UTC. */
export const AiWeeklyPanel: FC = () => {
    const [week, setWeek] = useState<string>()

    const t = useTranslations('ai.weekly')
    const getWeaknessLabel = useAiWeaknessLabel()
    const weekly = useQuery(aiWeeklyQueryOptions(week))
    const interpret = useInterpretAiWeekly()

    const openWeek = (start: string) => {
        setWeek(start)
        interpret.reset()
    }

    const renderWeek = ({ week: { start, end, in_progress } }: AiWeekly) => (
        <div className='flex flex-wrap items-center gap-2'>
            <Button type='button' variant='outline' size='sm' onClick={() => openWeek(shiftWeek(start, -1))}>
                {t('previousWeek')}
            </Button>
            <span className='text-xs leading-5 tabular-nums'>
                {start} ~ {end} (UTC)
            </span>
            {in_progress ? <Badge variant='secondary'>{t('inProgress')}</Badge> : null}
            <Button type='button' variant='outline' size='sm' disabled={in_progress} onClick={() => openWeek(shiftWeek(start, 1))}>
                {t('nextWeek')}
            </Button>
        </div>
    )

    const renderTotals = ({ totals, previous }: AiWeekly) => {
        const columns: DataTableColumn<TotalRow>[] = [
            { key: 'item', label: t('itemHeader'), isFlexible: true, renderCell: ({ label }) => label },
            { key: 'current', label: t('thisWeekHeader'), width: 96, align: 'end', isMono: true, renderCell: ({ current }) => current },
            {
                key: 'previous',
                label: t('previousWeekHeader'),
                width: 96,
                align: 'end',
                isMono: true,
                renderCell: (row) => <span className='text-muted-foreground'>{row.previous}</span>,
            },
        ]
        const rows = [
            ...COUNT_ROWS.map(({ key, labelKey }) => ({
                key,
                label: t(`totals.${labelKey}`),
                current: formatCount(totals[key]),
                previous: formatCount(previous[key]),
            })),
            {
                key: 'fast_share',
                label: t('fastShare'),
                current: formatAiRatio(totals.fast_share, 0),
                previous: formatAiRatio(previous.fast_share, 0),
            },
        ]

        return (
            <div className='max-w-md border border-border'>
                <DataTable label={t('caption')} columns={columns} rows={rows} getRowKey={({ key }) => key} />
            </div>
        )
    }

    const renderFocus = (rows: readonly FocusRow[]) => {
        const renderValue = ({ key, unit }: FocusRow, value: number | null) => formatAiWeaknessValue(key, unit, value)
        const columns: DataTableColumn<FocusRow>[] = [
            { key: 'focus', label: t('focusHeader'), isFlexible: true, renderCell: ({ key }) => getWeaknessLabel(key) },
            { key: 'value', label: t('thisWeekHeader'), width: 88, align: 'end', isMono: true, renderCell: (row) => renderValue(row, row.value) },
            {
                key: 'previous',
                label: t('previousWeekHeader'),
                width: 88,
                align: 'end',
                isMono: true,
                renderCell: (row) => <span className='text-muted-foreground'>{renderValue(row, row.previous)}</span>,
            },
            {
                key: 'profile',
                label: t('profileHeader'),
                width: 104,
                align: 'end',
                isMono: true,
                renderCell: (row) => <span className='text-muted-foreground'>{renderValue(row, row.profile_value)}</span>,
            },
        ]

        return (
            <AiSubsection title={t('focusCaption')}>
                <div className='max-w-xl border border-border'>
                    <DataTable label={t('focusCaption')} columns={columns} rows={rows} getRowKey={({ key }) => key} />
                </div>
            </AiSubsection>
        )
    }

    const renderLampChanges = (changes: AiWeekly['lamp_changes']) => (
        <ul aria-label={t('lampChangesLabel')} className='flex flex-col divide-y divide-border border border-border'>
            {changes.map(({ key, title, level, scratch_auto, from_lamp, from_assist_grade, to_lamp, to_assist_grade }) => (
                <li key={`${key}-${scratch_auto}`} className='flex min-h-9 flex-wrap items-center gap-x-2 gap-y-1 px-3 py-1.5 text-xs'>
                    {level ? <Badge variant='outline'>{level}</Badge> : null}
                    <span className='max-w-full min-w-0 truncate leading-normal'>{title || t('untitled')}</span>
                    <LampLabel lamp={from_lamp} assistGrade={from_assist_grade} />
                    <span aria-hidden='true'>→</span>
                    <LampLabel lamp={to_lamp} assistGrade={to_assist_grade} />
                    {scratch_auto ? <ScratchAutoBadge /> : null}
                </li>
            ))}
        </ul>
    )

    const renderContent = (view: AiWeekly) => {
        const { week: shownWeek, training, focus = [], lamp_changes, notice } = view
        const answer = interpret.data ?? view.ai

        return (
            <>
                {renderWeek(view)}
                {renderTotals(view)}
                {training && (training.created > 0 || training.plays > 0) ? (
                    <p className='text-xs leading-5 break-keep tabular-nums'>{t('training', training)}</p>
                ) : null}
                {focus.length === 0 ? null : renderFocus(focus)}
                {lamp_changes.length === 0 ? null : renderLampChanges(lamp_changes)}
                {notice === null ? null : <AiDataNotice need={notice.need} />}
                <AiInterpretSection
                    label={t('aiLabel')}
                    meta={answer}
                    isPending={interpret.isPending}
                    error={interpret.error}
                    isBlocked={notice !== null}
                    onInterpret={() => interpret.mutate({ week: shownWeek.start })}>
                    {answer === null ? null : (
                        <>
                            <p className='text-xs leading-5 font-medium break-keep'>{answer.output.headline}</p>
                            <AiInsightList label={t('highlightsLabel')} insights={answer.output.highlights} />
                            <p className='text-xs leading-5 break-keep text-muted-foreground'>
                                {t('nextWeekNote', { text: answer.output.next_week })}
                            </p>
                        </>
                    )}
                </AiInterpretSection>
            </>
        )
    }

    return (
        <Section title={t('title')} contentClassName='gap-4 p-3.5'>
            <AiPanelStatus query={weekly} loadingLabel={t('loading')} errorTitle={t('loadError')} />
            {weekly.data === undefined ? null : renderContent(weekly.data)}
        </Section>
    )
}
