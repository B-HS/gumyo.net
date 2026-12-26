'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { aiProfileQueryOptions } from '@entities/rbms/ai-profile/ai-profile.query-options'
import { useInterpretAiReport } from '@entities/rbms/ai-report/ai-report.query'
import { aiReportQueryOptions } from '@entities/rbms/ai-report/ai-report.query-options'
import type { AiReport } from '@entities/rbms/ai-report/ai-report.schema'
import { AiDataNotice } from '@features/rbms/ai-data-notice/ai-data-notice'
import { AiWeaknessList } from '@features/rbms/ai-weakness/ai-weakness-list'
import { AiInsightList } from '@features/rbms/ai/ai-insight-list'
import { AiInterpretSection } from '@features/rbms/ai/ai-interpret-section'
import { AiPanelStatus } from '@features/rbms/ai/ai-panel-status'
import { AiTagResidualList } from '@features/rbms/ai/ai-tag-residual-list'
import { formatAiMs, formatAiRatio } from '@features/rbms/ai/format-ai-value'
import { useAiPatternTagLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { getAiHubPath } from '@shared/rbms/lib/ai-path'
import { formatCount } from '@shared/ui/format-count'
import { Section } from '@shared/ui/section'

const SEPARATOR = ' · '
const NOTE_CLASS = 'text-2xs leading-4 break-keep text-muted-foreground'
const BULLET_CLASS = 'list-disc ps-5 text-xs leading-5 break-keep'

/** The newest analysed plays in numbers, then what the AI reads from them. */
export const AiReportPanel: FC = () => {
    const t = useTranslations('ai.report')
    const tProfile = useTranslations('pages.ai.profile')
    const getTagLabel = useAiPatternTagLabel()
    const report = useQuery(aiReportQueryOptions())
    const interpret = useInterpretAiReport()
    const profileKeys = report.data?.profile_keys ?? []
    const hasProfileKeys = profileKeys.length > 0
    const profile = useQuery({ ...aiProfileQueryOptions(), enabled: hasProfileKeys })
    const profileItems = (profile.data?.weaknesses ?? []).filter(({ key }) => profileKeys.includes(key))

    const renderLanes = (lanes: AiReport['lanes']) => (
        <ul
            aria-label={t('lanesLabel')}
            className='grid grid-cols-4 gap-px border border-border bg-border bg-clip-padding text-2xs leading-4 tabular-nums sm:grid-cols-8'>
            {lanes.map(({ key, name, ex_ratio, fast_share }) => (
                <li key={key} className='flex min-w-0 flex-col bg-card p-2'>
                    <span className='text-xs font-medium'>{name}</span>
                    <span>EX {formatAiRatio(ex_ratio)}</span>
                    <span className='text-muted-foreground'>FAST {formatAiRatio(fast_share)}</span>
                </li>
            ))}
        </ul>
    )

    const renderHabits = ({ timing, fatigue, density, options, preferred, score_rows }: AiReport) => {
        const notes = [
            density.length > 0 &&
                t('density', {
                    rows: density.map(({ name, ex_ratio }) => t('densityRow', { name, ratio: formatAiRatio(ex_ratio) })).join(SEPARATOR),
                }),
            options.length > 0 && t('options', { rows: options.map(({ option, plays }) => t('optionRow', { option, plays })).join(SEPARATOR) }),
            preferred.length > 0 &&
                t('preferred', { rows: preferred.map(({ tag, diff }) => `${getTagLabel(tag)} +${formatAiRatio(diff)}`).join(SEPARATOR) }),
            t('scoreRows', { plays: score_rows.plays, fast: formatCount(score_rows.fast), slow: formatCount(score_rows.slow) }),
        ].filter((note) => note !== false)

        return (
            <section aria-label={t('habitsLabel')} className='flex flex-col gap-1 tabular-nums'>
                <p className='text-xs leading-5'>{t('timing', { mean: formatAiMs(timing.mean_ms), fatigue: formatAiRatio(fatigue.mean_delta) })}</p>
                {notes.map((note) => (
                    <p key={note} className={NOTE_CLASS}>
                        {note}
                    </p>
                ))}
            </section>
        )
    }

    const renderAnswer = ({ headline, strengths, weaknesses, habits, practice_focus, caveats }: NonNullable<AiReport['ai']>['output']) => (
        <>
            <p className='text-xs leading-5 font-medium break-keep'>{headline}</p>
            <AiInsightList label={t('strengths')} insights={strengths} />
            <AiInsightList label={t('weaknesses')} insights={weaknesses} />
            <AiInsightList label={t('habits')} insights={habits} />
            {practice_focus.length === 0 ? null : (
                <ul aria-label={t('practiceLabel')} className={BULLET_CLASS}>
                    {practice_focus.map(({ key, action }) => (
                        <li key={`${key}-${action}`}>{action}</li>
                    ))}
                </ul>
            )}
            {caveats.length === 0 ? null : (
                <ul aria-label={t('caveatsLabel')} className={`${BULLET_CLASS} text-muted-foreground`}>
                    {caveats.map((caveat) => (
                        <li key={caveat}>{caveat}</li>
                    ))}
                </ul>
            )}
        </>
    )

    const renderContent = (view: AiReport) => {
        const { plays, tags, lanes, notice } = view
        const answer = interpret.data ?? view.ai
        const notes = [
            plays.stale > 0 ? t('staleNote', { stale: plays.stale }) : '',
            plays.failed > 0 ? t('failedNote', { failed: plays.failed }) : '',
        ].join('')

        return (
            <>
                <p className={NOTE_CLASS}>{t('intro', { analyzed: plays.analyzed, measured: plays.measured, notes })}</p>
                {tags.length === 0 ? null : <AiTagResidualList label={t('tagsLabel')} rows={tags} />}
                {hasProfileKeys ? <AiPanelStatus query={profile} loadingLabel={tProfile('loading')} errorTitle={tProfile('loadError')} /> : null}
                {profileItems.length === 0 ? null : (
                    <div className='border border-border'>
                        <AiWeaknessList
                            label={t('profileKeysLabel')}
                            items={profileItems}
                            getFolderHref={(key) => getAiHubPath('recommend', key)}
                            getTrainingHref={(key) => getAiHubPath('training', key)}
                        />
                    </div>
                )}
                {lanes.length === 0 ? null : renderLanes(lanes)}
                {renderHabits(view)}
                {notice === null ? null : <AiDataNotice need={notice.need} />}
                <AiInterpretSection
                    label={t('aiLabel')}
                    meta={answer}
                    isPending={interpret.isPending}
                    error={interpret.error}
                    isBlocked={notice !== null}
                    onInterpret={() => interpret.mutate({})}>
                    {answer === null ? null : renderAnswer(answer.output)}
                </AiInterpretSection>
            </>
        )
    }

    return (
        <Section title={t('title')} contentClassName='gap-4 p-3.5'>
            <AiPanelStatus query={report} loadingLabel={t('loading')} errorTitle={t('loadError')} />
            {report.data === undefined ? null : renderContent(report.data)}
        </Section>
    )
}
