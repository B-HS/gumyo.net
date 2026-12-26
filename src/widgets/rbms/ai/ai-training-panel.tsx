'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { aiTrainingChartsQueryOptions } from '@entities/rbms/ai-training/ai-training.query-options'
import type { AiTrainingChartList } from '@entities/rbms/ai-training/ai-training.schema'
import { AiPanelStatus } from '@features/rbms/ai/ai-panel-status'
import { AiSetupNotice } from '@features/rbms/ai/ai-setup-notice'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'
import { Section } from '@shared/ui/section'
import { AiTrainingCreateForm } from '@widgets/rbms/ai/ai-training-create-form'
import { AiTrainingList } from '@widgets/rbms/ai/ai-training-list'

export type AiTrainingPanelProps = {
    /** The weakness of a link from the profile. The form starts with it. Give it as the `key` too. */
    initialFocusKey: string | null
}

/** Makes training charts and lists them. Without a key or with a full list, the form gives way to what to do first. */
export const AiTrainingPanel: FC<AiTrainingPanelProps> = ({ initialFocusKey }) => {
    const t = useTranslations('pages.ai.training')
    const training = useQuery(aiTrainingChartsQueryOptions())

    const renderForm = ({ needs_key, can_create, limit }: AiTrainingChartList) => {
        if (needs_key) return <AiSetupNotice reason='no_key' />

        return can_create ? (
            <AiTrainingCreateForm initialFocusKey={initialFocusKey} />
        ) : (
            <EmptyState size='section' title={t('fullTitle')} description={t('fullDescription', { limit })} />
        )
    }

    return (
        <>
            <Section title={t('title')} contentClassName='gap-4 p-3.5'>
                <AiPanelStatus query={training} loadingLabel={t('loading')} errorTitle={t('loadError')} />
                {training.data === undefined ? null : (
                    <>
                        <p className='text-xs leading-5 tabular-nums'>
                            {t('usage', { used: formatCount(training.data.used), limit: formatCount(training.data.limit) })}
                        </p>
                        {renderForm(training.data)}
                    </>
                )}
            </Section>
            <Section title={t('list.title')} contentClassName='gap-3 p-3.5'>
                <div className='flex flex-col gap-1 text-2xs leading-4 break-keep text-muted-foreground'>
                    <p>{t('guide.intro')}</p>
                    <p>{t('guide.steps')}</p>
                </div>
                {training.data === undefined ? null : <AiTrainingList charts={training.data.charts} />}
            </Section>
        </>
    )
}
