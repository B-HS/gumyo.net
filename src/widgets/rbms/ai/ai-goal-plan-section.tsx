'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useInterpretAiGoalPlan } from '@entities/rbms/ai-goal/ai-goal.query'
import { aiGoalPlanQueryOptions } from '@entities/rbms/ai-goal/ai-goal.query-options'
import type { AiGoalPlan } from '@entities/rbms/ai-goal/ai-goal.schema'
import { useCreateAiPracticeFolder } from '@entities/rbms/ai-recommend/ai-recommend.query'
import { clipFolderDescription } from '@entities/rbms/folder/folder.schema'
import { AiDataNotice } from '@features/rbms/ai-data-notice/ai-data-notice'
import { AiChartCandidateList } from '@features/rbms/ai/ai-chart-candidate-list'
import { AiInterpretSection } from '@features/rbms/ai/ai-interpret-section'
import { AiPanelStatus } from '@features/rbms/ai/ai-panel-status'
import { BusyButton } from '@shared/ui/busy-button'

type AiGoalPlanSectionProps = { goalId: string; symbol: string }

type PlanStep = NonNullable<AiGoalPlan['ai']>['output']['steps'][number]

/** What is left of a goal, and the weeks that the AI planned for it. */
export const AiGoalPlanSection: FC<AiGoalPlanSectionProps> = ({ goalId, symbol }) => {
    const t = useTranslations('ai.goalPlan')
    const plan = useQuery(aiGoalPlanQueryOptions(goalId))
    const interpret = useInterpretAiGoalPlan()
    const createFolder = useCreateAiPracticeFolder()

    const renderStep = ({ week_index, focus, chart_md5s }: PlanStep, titles: ReadonlyMap<string, string>) => {
        const nameSuffix = t('folderNameSuffix', { week: week_index })
        const isCreating = createFolder.isPending && createFolder.variables.name_suffix === nameSuffix
        const handleCreate = () =>
            createFolder.mutate({
                source: 'goal',
                goal_id: goalId,
                name_suffix: nameSuffix,
                description: clipFolderDescription(focus),
                items: chart_md5s.map((md5) => ({ md5, memo: '' })),
            })

        return (
            <li key={week_index} className='flex flex-col items-start gap-1 px-3 py-2 text-xs leading-5'>
                <span className='min-w-0 font-medium break-keep wrap-anywhere'>{t('stepHeading', { week: week_index, focus })}</span>
                {chart_md5s.length === 0 ? null : (
                    <>
                        <span className='wrap-anywhere text-muted-foreground'>{chart_md5s.map((md5) => titles.get(md5) ?? md5).join(', ')}</span>
                        <BusyButton
                            type='button'
                            variant='outline'
                            size='xs'
                            isBusy={isCreating}
                            disabled={createFolder.isPending && !isCreating}
                            onClick={handleCreate}>
                            {t('createFolder')}
                        </BusyButton>
                    </>
                )}
            </li>
        )
    }

    const renderContent = ({ remaining, notice, ai }: AiGoalPlan) => {
        const answer = interpret.data ?? ai
        const titles = new Map(remaining.map(({ md5, title }) => [md5, title]))

        return (
            <>
                {notice === null ? null : <AiDataNotice need={notice.need} />}
                {remaining.length === 0 ? null : <AiChartCandidateList label={t('remainingLabel')} symbol={symbol} candidates={remaining} />}
                <AiInterpretSection
                    label={t('aiLabel')}
                    meta={answer}
                    isPending={interpret.isPending}
                    error={interpret.error}
                    isBlocked={notice !== null}
                    onInterpret={() => interpret.mutate({ goalId })}>
                    {answer === null ? null : (
                        <>
                            <p className='text-xs leading-5 break-keep'>{answer.output.summary}</p>
                            <ol aria-label={t('stepsLabel')} className='flex flex-col divide-y divide-border border border-border empty:hidden'>
                                {answer.output.steps.map((step) => renderStep(step, titles))}
                            </ol>
                        </>
                    )}
                </AiInterpretSection>
            </>
        )
    }

    return (
        <div className='flex min-w-0 flex-col gap-3 border-t border-border pt-3'>
            <AiPanelStatus query={plan} loadingLabel={t('loading')} errorTitle={t('loadError')} />
            {plan.data === undefined ? null : renderContent(plan.data)}
        </div>
    )
}
