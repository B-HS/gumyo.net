'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { Progress } from '@sharpening/core/components/progress'
import { useArchiveAiGoal, useCreateAiGoal } from '@entities/rbms/ai-goal/ai-goal.query'
import { aiGoalsQueryOptions } from '@entities/rbms/ai-goal/ai-goal.query-options'
import { AI_GOAL_FORM_LIMIT, type AiGoal, type AiGoalParams, type AiGoalProgress } from '@entities/rbms/ai-goal/ai-goal.schema'
import { aiProfileQueryOptions } from '@entities/rbms/ai-profile/ai-profile.query-options'
import { aiRecommendQueryOptions } from '@entities/rbms/ai-recommend/ai-recommend.query-options'
import { AiGoalForm } from '@features/rbms/ai/ai-goal-form'
import { AiPanelStatus } from '@features/rbms/ai/ai-panel-status'
import { toPercent } from '@shared/lib/math'
import { AI_DENSITY_LIMIT_KEY, formatAiWeaknessValue, isAiResidualGoalKey } from '@shared/rbms/lib/ai-weakness-key'
import { BusyButton } from '@shared/ui/busy-button'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'
import { Section } from '@shared/ui/section'
import { AiGoalPlanSection } from '@widgets/rbms/ai/ai-goal-plan-section'

const { ACTIVE_MAX } = AI_GOAL_FORM_LIMIT
const PERCENT_SCALE = 100

const getProfileMeasure = (params: AiGoalParams) => {
    if (params.kind === 'weakness_residual') return { key: params.key, unit: 'ex_residual', baseline: params.baseline }
    if (params.kind === 'density_limit') return { key: AI_DENSITY_LIMIT_KEY, unit: 'nps', baseline: params.baseline }
    return null
}

const getProgressPercent = ({ ratio, achieved, target }: AiGoalProgress) =>
    typeof ratio === 'number' ? ratio * PERCENT_SCALE : toPercent(achieved, Math.max(0, target))

/** The goals of the player. The server computes how far each one is, and the AI only plans the weeks. */
export const AiGoalPanel: FC = () => {
    const [openGoalId, setOpenGoalId] = useState<string | null>(null)

    const t = useTranslations()
    const goals = useQuery(aiGoalsQueryOptions())
    const recommend = useQuery(aiRecommendQueryOptions())
    const profile = useQuery(aiProfileQueryOptions())
    const create = useCreateAiGoal()
    const archive = useArchiveAiGoal()
    const table = recommend.data?.table

    const renderProgress = ({ params }: AiGoal, progress: AiGoalProgress) => {
        const measure = getProfileMeasure(params)
        const updates = progress.recent_updates

        return (
            <div className='flex flex-col gap-1.5'>
                <Progress value={getProgressPercent(progress)} aria-label={t('ai.goal.progressLabel', { label: progress.label })} />
                <span className='text-2xs leading-4 text-muted-foreground tabular-nums'>
                    {measure === null
                        ? t('ai.goal.progressText', { achieved: formatCount(progress.achieved), target: formatCount(progress.target), updates })
                        : t('ai.goal.profileProgressText', {
                              current: formatAiWeaknessValue(measure.key, measure.unit, progress.current ?? null),
                              baseline: formatAiWeaknessValue(measure.key, measure.unit, measure.baseline),
                              target: formatAiWeaknessValue(measure.key, measure.unit, progress.target),
                              updates,
                          })}
                </span>
            </div>
        )
    }

    const renderGoal = (goal: AiGoal) => {
        const { id, params, progress } = goal
        const isOpen = openGoalId === id

        return (
            <li key={id} className='flex min-w-0 flex-col gap-2 border border-border p-3'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                    <span className='min-w-0 text-xs leading-5 font-medium wrap-anywhere'>
                        {progress?.label ?? t(`pages.ai.goalForm.goalKind.${params.kind}`)}
                    </span>
                    <span className='flex items-center gap-2'>
                        {progress?.done ? <Badge variant='success'>{t('ai.goal.done')}</Badge> : null}
                        <Button type='button' variant='ghost' size='xs' aria-expanded={isOpen} onClick={() => setOpenGoalId(isOpen ? null : id)}>
                            {isOpen ? t('ai.goal.closePlan') : t('ai.goal.openPlan')}
                        </Button>
                        <BusyButton
                            type='button'
                            variant='ghost'
                            size='xs'
                            isBusy={archive.isPending && archive.variables === id}
                            disabled={archive.isPending && archive.variables !== id}
                            onClick={() => archive.mutate(id)}>
                            {t('ai.goal.archive')}
                        </BusyButton>
                    </span>
                </div>
                {progress === null ? null : renderProgress(goal, progress)}
                {isOpen ? <AiGoalPlanSection goalId={id} symbol={table?.symbol ?? ''} /> : null}
            </li>
        )
    }

    const renderGoals = (items: readonly AiGoal[]) =>
        items.length === 0 ? (
            <EmptyState size='section' title={t('ai.goal.emptyTitle')} description={t('ai.goal.emptyDescription')} />
        ) : (
            <ul aria-label={t('ai.goal.listLabel')} className='flex flex-col gap-3'>
                {items.map(renderGoal)}
            </ul>
        )

    return (
        <Section title={t('ai.goal.title')} contentClassName='gap-4 p-3.5'>
            <AiPanelStatus query={recommend} loadingLabel={t('ai.recommend.loading')} errorTitle={t('ai.recommend.loadError')} />
            {recommend.data === undefined ? null : (
                <AiGoalForm
                    tableId={recommend.data.table.id}
                    symbol={recommend.data.table.symbol}
                    levels={recommend.data.levels.map(({ level }) => level)}
                    weaknessKeys={profile.data?.weaknesses.map(({ key }) => key).filter(isAiResidualGoalKey)}
                    isSubmitting={create.isPending}
                    isFull={(goals.data?.length ?? 0) >= ACTIVE_MAX}
                    onSubmit={(input) => create.mutate(input)}
                />
            )}
            {profile.isLoadingError ? (
                <AiPanelStatus query={profile} loadingLabel={t('pages.ai.profile.loading')} errorTitle={t('pages.ai.profile.loadError')} />
            ) : null}
            <p className='text-2xs leading-4 break-keep text-muted-foreground'>{t('ai.goal.description', { max: ACTIVE_MAX })}</p>
            <AiPanelStatus query={goals} loadingLabel={t('ai.goal.loading')} errorTitle={t('ai.goal.loadError')} />
            {goals.data === undefined ? null : renderGoals(goals.data)}
        </Section>
    )
}
