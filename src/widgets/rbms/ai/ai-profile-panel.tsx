'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { aiProfileQueryOptions } from '@entities/rbms/ai-profile/ai-profile.query-options'
import type { AiProfile, AiProfileCell } from '@entities/rbms/ai-profile/ai-profile.schema'
import { AiDataNotice } from '@features/rbms/ai-data-notice/ai-data-notice'
import { AiSampleBadge } from '@features/rbms/ai-weakness/ai-sample-badge'
import { AiWeaknessList } from '@features/rbms/ai-weakness/ai-weakness-list'
import { AiBpContextList } from '@features/rbms/ai/ai-bp-context-list'
import { AiComboGrid } from '@features/rbms/ai/ai-combo-grid'
import { AiDensityLimitChart } from '@features/rbms/ai/ai-density-limit-chart'
import { AiHandBalance } from '@features/rbms/ai/ai-hand-balance'
import { AiPanelStatus } from '@features/rbms/ai/ai-panel-status'
import { AiSubsection } from '@features/rbms/ai/ai-subsection'
import { AiTagResidualList } from '@features/rbms/ai/ai-tag-residual-list'
import { AiTagTimingChart } from '@features/rbms/ai/ai-tag-timing-chart'
import { formatAiRatio } from '@features/rbms/ai/format-ai-value'
import { AI_HAND_KEYS, AI_LANE_NAMES, type AiWeaknessKind } from '@shared/rbms/constants/ai-weakness'
import { useAiPatternTagLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { getAiHubPath } from '@shared/rbms/lib/ai-path'
import { formatAiWeaknessValue, splitAiWeaknessKey } from '@shared/rbms/lib/ai-weakness-key'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'
import { Section } from '@shared/ui/section'

const MAX_TAG_ROWS = 12
const MAX_TIMING_ROWS = 10
const MAX_CONTEXT_ROWS = 5
const FATIGUE_KEY = 'fatigue'
const SUSTAINED_KEY = 'density:sustained'

const getArgument = ({ key }: AiProfileCell) => splitAiWeaknessKey(key)?.parts[0] ?? ''

const isTested = ({ evidence, value }: AiProfileCell) => evidence !== 'insufficient' && value !== null

const sortByName = (cells: readonly AiProfileCell[], names: readonly string[]) =>
    cells.toSorted((left, right) => names.indexOf(getArgument(left)) - names.indexOf(getArgument(right)))

const createTimingRow = (cell: AiProfileCell, getTagLabel: (tag: string) => string) =>
    cell.timing === null
        ? []
        : [
              {
                  key: cell.key,
                  label: getTagLabel(getArgument(cell)),
                  deviationMs: cell.value ?? 0,
                  sdMs: cell.timing.sd_ms,
                  fastShare: cell.timing.fast_share,
                  evidence: cell.evidence,
              },
          ]

/** The patterns that the player cannot hit and the density that the player cannot hold. The server computes all of it without the AI. */
export const AiProfilePanel: FC = () => {
    const t = useTranslations('pages.ai')
    const getTagLabel = useAiPatternTagLabel()
    const profile = useQuery(aiProfileQueryOptions())

    const renderDensity = ({ density }: AiProfile) => {
        const { curve, baseline_ex, comfort_nps, limit_nps_ex, limit_nps_bp, max_seen_nps, peak_seen_2s, ceiling_reached_ex } = density
        const { value, evidence, sample_level } = density.sustained_minus_burst
        const formatNps = (nps: number | null) => (nps === null ? t('profile.none') : t('profile.npsValue', { nps }))

        return (
            <AiSubsection title={t('profile.densityTitle')}>
                {curve.length === 0 ? (
                    <p className='text-xs leading-5 break-keep text-muted-foreground'>{t('profile.densityInsufficient')}</p>
                ) : (
                    <>
                        <AiDensityLimitChart density={density} />
                        <p className='flex flex-wrap items-center gap-2 text-xs leading-5 tabular-nums'>
                            {t('profile.densitySummary', {
                                comfort: formatNps(comfort_nps),
                                limitEx: formatNps(limit_nps_ex),
                                limitBp: formatNps(limit_nps_bp),
                            })}
                            <Badge variant='outline'>{t(`evidence.${density.evidence}`)}</Badge>
                        </p>
                        <p className='text-2xs leading-4 text-muted-foreground tabular-nums'>
                            {t('profile.densitySeen', {
                                maxSeen: formatNps(max_seen_nps),
                                peak: formatNps(peak_seen_2s),
                                baseline: formatAiRatio(baseline_ex),
                            })}
                        </p>
                        {ceiling_reached_ex ? null : <p className='text-xs leading-5 break-keep'>{t('profile.noCeiling')}</p>}
                    </>
                )}
                <p className='flex flex-wrap items-center gap-2 text-xs leading-5 tabular-nums'>
                    {t('profile.sustained', { value: formatAiWeaknessValue(SUSTAINED_KEY, 'ratio', value) })}
                    <AiSampleBadge evidence={evidence} sampleLevel={sample_level} />
                </p>
            </AiSubsection>
        )
    }

    const renderProfile = (view: AiProfile) => {
        const { window, notice, weaknesses, strengths, cells, bp_runs, gauge, soflan } = view
        const listCells = (kind: AiWeaknessKind) => cells.filter(({ key }) => splitAiWeaknessKey(key)?.kind === kind)
        const listContexts = (kind: AiWeaknessKind) =>
            listCells(kind)
                .toSorted((left, right) => (right.value ?? 0) - (left.value ?? 0))
                .slice(0, MAX_CONTEXT_ROWS)
        const tagRows = listCells('tag')
            .filter(isTested)
            .toSorted((left, right) => (left.value ?? 0) - (right.value ?? 0))
            .slice(0, MAX_TAG_ROWS)
            .map((cell) => ({ tag: getArgument(cell), residual: cell.value ?? 0, grade: cell.evidence }))
        const timingRows = listCells('timing')
            .filter(isTested)
            .flatMap((cell) => createTimingRow(cell, getTagLabel))
            .toSorted((left, right) => Math.abs(right.deviationMs) - Math.abs(left.deviationMs))
            .slice(0, MAX_TIMING_ROWS)
        const fatigue = cells.find(({ key }) => key === FATIGUE_KEY)

        return (
            <>
                <div className='flex flex-col gap-1 text-2xs leading-4 break-keep text-muted-foreground'>
                    <p>
                        {t('profile.intro', {
                            days: window.days,
                            plays: formatCount(window.plays),
                            charts: formatCount(window.charts),
                            notes: formatCount(window.notes),
                        })}
                    </p>
                    <p>{t('profile.windowNotes', { auto: window.auto_plays, training: window.training_plays, stale: window.stale })}</p>
                    <p>{t('profile.trainingClusterNote')}</p>
                </div>
                {notice === null ? null : <AiDataNotice need={notice.need} />}
                {renderDensity(view)}
                <AiSubsection title={t('profile.weaknessesTitle')}>
                    {weaknesses.length === 0 ? (
                        <p className='text-xs leading-5 break-keep text-muted-foreground'>{t('profile.weaknessesEmpty')}</p>
                    ) : (
                        <div className='border border-border'>
                            <AiWeaknessList
                                label={t('profile.weaknessesTitle')}
                                items={weaknesses}
                                getFolderHref={(key) => getAiHubPath('recommend', key)}
                                getTrainingHref={(key) => getAiHubPath('training', key)}
                            />
                        </div>
                    )}
                </AiSubsection>
                {strengths.length === 0 ? null : (
                    <AiSubsection title={t('profile.strengthsTitle')}>
                        <div className='border border-border'>
                            <AiWeaknessList label={t('profile.strengthsTitle')} items={strengths} />
                        </div>
                    </AiSubsection>
                )}
                {tagRows.length === 0 ? null : (
                    <AiSubsection title={t('profile.tagsTitle')}>
                        <AiTagResidualList label={t('profile.tagsTitle')} rows={tagRows} />
                    </AiSubsection>
                )}
                {timingRows.length === 0 ? null : (
                    <AiSubsection title={t('profile.timingTitle')}>
                        <AiTagTimingChart label={t('profile.timingTitle')} rows={timingRows} />
                    </AiSubsection>
                )}
                <AiSubsection title={t('profile.comboTitle')} hint={t('profile.comboHint')}>
                    <AiComboGrid cells={listCells('combo')} />
                </AiSubsection>
                <AiSubsection title={t('profile.handTitle')}>
                    <AiHandBalance hands={sortByName(listCells('hand'), AI_HAND_KEYS)} lanes={sortByName(listCells('lane'), AI_LANE_NAMES)} />
                </AiSubsection>
                <AiSubsection title={t('profile.contextTitle')}>
                    <AiBpContextList
                        bpContexts={listContexts('bp_context')}
                        gaugeContexts={listContexts('gauge_context')}
                        bpRuns={bp_runs}
                        gauge={gauge}
                    />
                </AiSubsection>
                <p className='text-2xs leading-4 text-muted-foreground tabular-nums'>
                    {t('profile.soflanLine', { events: formatCount(soflan.events), share: formatAiRatio(soflan.adjusted_share, 0) })}
                    {fatigue ? ` · ${t('profile.fatigueLine', { value: formatAiWeaknessValue(fatigue.key, fatigue.unit, fatigue.value) })}` : null}
                </p>
            </>
        )
    }

    const renderContent = (view: AiProfile) =>
        view.window.plays === 0 ? (
            <EmptyState size='section' title={t('profile.emptyTitle')} description={t('profile.emptyDescription')} />
        ) : (
            renderProfile(view)
        )

    return (
        <Section title={t('profile.title')} contentClassName='gap-5 p-3.5'>
            <AiPanelStatus query={profile} loadingLabel={t('profile.loading')} errorTitle={t('profile.loadError')} />
            {profile.data === undefined ? null : renderContent(profile.data)}
        </Section>
    )
}
