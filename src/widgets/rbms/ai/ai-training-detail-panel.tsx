'use client'

import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Copy, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { aiTrainingChartQueryOptions } from '@entities/rbms/ai-training/ai-training.query-options'
import { AI_TRAINING_PLAYS_SHOWN, type AiTrainingChartDetail } from '@entities/rbms/ai-training/ai-training.schema'
import { AiPanelStatus } from '@features/rbms/ai/ai-panel-status'
import { AiSubsection } from '@features/rbms/ai/ai-subsection'
import { AiTrainingBeforeAfter } from '@features/rbms/ai/ai-training-before-after'
import { AiTrainingCorrectionList } from '@features/rbms/ai/ai-training-correction-list'
import { AiTrainingNotFound } from '@features/rbms/ai/ai-training-not-found'
import { AiTrainingPlayList } from '@features/rbms/ai/ai-training-play-list'
import { AiTrainingSectionStrip } from '@features/rbms/ai/ai-training-section-strip'
import { AiTrainingSectionTrend } from '@features/rbms/ai/ai-training-section-trend'
import { formatAiRatio } from '@features/rbms/ai/format-ai-value'
import { EpochTime } from '@features/rbms/epoch-time/epoch-time'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { Link, useRouter } from '@shared/i18n/navigation'
import { copyText } from '@shared/lib/copy-text'
import { useAiTrainingFocusLabel } from '@shared/rbms/hooks/use-ai-weakness-label'
import { getAiHubPath } from '@shared/rbms/lib/ai-path'
import { isAiTrainingPositionalKey } from '@shared/rbms/lib/ai-weakness-key'
import { BarButton } from '@shared/ui/bar-button'
import { FactTiles } from '@shared/ui/fact-tiles'
import { formatCount } from '@shared/ui/format-count'
import { Section } from '@shared/ui/section'
import { AiTrainingRemovalDialog } from '@widgets/rbms/ai/ai-training-removal-dialog'

export type AiTrainingDetailPanelProps = { chartId: string }

const LIST_PATH = getAiHubPath('training')
const MS_PER_SECOND = 1000
const NOTE_CLASS = 'text-2xs leading-4 break-keep text-muted-foreground'

/** One own training chart: how to get it, its sections, how each went over the plays and what became of the trained weaknesses. */
export const AiTrainingDetailPanel: FC<AiTrainingDetailPanelProps> = ({ chartId }) => {
    const [isRemovalOpen, setIsRemovalOpen] = useState(false)

    const t = useTranslations('pages.ai.training')
    const tCopy = useTranslations('pages.copyButton')
    const router = useRouter()
    const getFocusLabel = useAiTrainingFocusLabel()
    const { data: chart, error, ...query } = useQuery(aiTrainingChartQueryOptions(chartId))

    if (chart === undefined && isApiError(error) && error.status === HTTP_STATUS.NOT_FOUND) return <AiTrainingNotFound />
    if (chart === undefined)
        return (
            <Section title={t('detail.title')} contentClassName='p-3.5'>
                <AiPanelStatus query={query} loadingLabel={t('detail.loading')} errorTitle={t('detail.loadError')} />
            </Section>
        )

    const renderOverview = ({
        created_at,
        bpm,
        length_ms,
        note_count,
        play_level,
        play_count,
        best_ex_ratio,
        focus_keys,
        description,
        advice,
    }: AiTrainingChartDetail) => (
        <>
            <FactTiles
                className='grid-cols-2 border-b @md:grid-cols-4'
                items={[
                    { id: 'made', label: t('detail.made'), value: <EpochTime value={created_at} /> },
                    {
                        id: 'spec',
                        label: t('detail.spec'),
                        value: t('detail.specValue', { bpm, seconds: Math.round(length_ms / MS_PER_SECOND), notes: formatCount(note_count) }),
                    },
                    { id: 'play-level', label: t('detail.playLevel'), value: play_level },
                    {
                        id: 'plays',
                        label: t('detail.playsLabel'),
                        value: [
                            t('detail.playsValue', { count: play_count }),
                            ...(best_ex_ratio === null ? [] : [t('detail.best', { ratio: formatAiRatio(best_ex_ratio) })]),
                        ].join(' · '),
                    },
                ]}
            />
            <div className='flex flex-col gap-2 p-3.5 text-xs leading-5 break-keep'>
                <p className={NOTE_CLASS}>{t('detail.playLevelNote')}</p>
                <p>
                    <span className='text-muted-foreground'>{t('detail.focus')} </span>
                    {focus_keys.length === 0 ? t('detail.noFocus') : focus_keys.map(getFocusLabel).join(', ')}
                </p>
                {description ? <p>{description}</p> : null}
                {advice ? (
                    <p>
                        <span className='text-muted-foreground'>{t('detail.advice')} </span>
                        {advice}
                    </p>
                ) : null}
                <p className={NOTE_CLASS}>{t('detail.getInGame')}</p>
            </div>
        </>
    )

    const { title, download_url, sections, corrections, plays, play_count, before_after } = chart

    return (
        <>
            <Section
                title={title}
                end={
                    <>
                        <BarButton label={t('detail.backToList')} icon={<ArrowLeft />} isCollapsible href={LIST_PATH} linkComponent={Link} />
                        <BarButton
                            label={t('detail.copyUrl')}
                            icon={<Copy />}
                            isCollapsible
                            onClick={() => copyText(download_url, { success: t('detail.copied'), error: tCopy('failed') })}
                        />
                        <BarButton label={t('detail.remove')} icon={<Trash2 />} isCollapsible onClick={() => setIsRemovalOpen(true)} />
                    </>
                }
                contentClassName='@container'>
                {renderOverview(chart)}
            </Section>
            <Section title={t('detail.sectionsTitle')} contentClassName='gap-4 p-3.5'>
                {sections.some(({ focus_key }) => isAiTrainingPositionalKey(focus_key)) ? (
                    <p className='text-xs leading-5 break-keep'>{t('optionNotice')}</p>
                ) : null}
                <AiTrainingSectionStrip sections={sections} />
                {corrections.length === 0 ? null : (
                    <AiSubsection title={t('detail.correctionsTitle')} hint={t('detail.correctionsHint')}>
                        <AiTrainingCorrectionList corrections={corrections} />
                    </AiSubsection>
                )}
            </Section>
            <Section title={t('detail.trendTitle')} contentClassName='gap-3 p-3.5'>
                <p className={NOTE_CLASS}>{t('detail.trendHint')}</p>
                <AiTrainingSectionTrend sections={sections} plays={plays} />
            </Section>
            <Section title={t('detail.beforeAfterTitle')} contentClassName='gap-3 p-3.5'>
                {before_after.length === 0 ? (
                    <p className={NOTE_CLASS}>{t('detail.beforeAfterEmpty')}</p>
                ) : (
                    <AiTrainingBeforeAfter items={before_after} />
                )}
            </Section>
            <Section title={t('detail.playsTitle')} contentClassName='gap-3 p-3.5'>
                {plays.length === 0 ? (
                    <p className={NOTE_CLASS}>{t('detail.playsEmpty')}</p>
                ) : (
                    <>
                        <p className={NOTE_CLASS}>
                            {t('detail.playsShown', { shown: plays.length, total: play_count, max: AI_TRAINING_PLAYS_SHOWN })}
                        </p>
                        <AiTrainingPlayList plays={plays} />
                    </>
                )}
            </Section>
            <AiTrainingRemovalDialog
                chart={chart}
                isOpen={isRemovalOpen}
                onOpenChange={setIsRemovalOpen}
                onRemoved={() => router.replace(LIST_PATH)}
            />
        </>
    )
}
