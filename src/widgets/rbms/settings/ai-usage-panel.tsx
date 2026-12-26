'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { aiCredentialsQueryOptions, aiUsageQueryOptions, aiUserSettingQueryOptions } from '@entities/rbms/ai/ai.query-options'
import { AiTokenUsageLine } from '@features/rbms/ai-usage/ai-token-usage-line'
import { AiUsageMeter } from '@features/rbms/ai-usage/ai-usage-meter'
import { SectionFootnote } from '@features/rbms/section-footnote/section-footnote'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { Section } from '@shared/ui/section'
import { AiUserSettingForm } from '@widgets/rbms/settings/ai-user-setting-form'
import { SettingsLoadError } from '@widgets/rbms/settings/settings-load-error'

const SKELETON_ROW_COUNT = 3

export const AiUsagePanel: FC = () => {
    const t = useTranslations('settings.usagePanel')
    const usage = useQuery(aiUsageQueryOptions())
    const setting = useQuery(aiUserSettingQueryOptions())
    const credentials = useQuery(aiCredentialsQueryOptions())

    const queries = [usage, setting, credentials]
    const missingQueries = queries.filter(({ data }) => data === undefined)
    const hasFailed = missingQueries.some(({ isError }) => isError)
    const { data: summary } = usage

    const retry = () => Promise.all(missingQueries.map(({ refetch }) => refetch()))

    return (
        <Section title={t('title')} foot={<SectionFootnote>{t('footnote')}</SectionFootnote>}>
            {summary && (
                <div className='flex max-w-xl flex-col gap-3 p-3.5'>
                    <div className='flex flex-col gap-1'>
                        <AiUsageMeter label={t('todayCalls')} used={summary.today.calls} limit={summary.limits.daily_calls} unit={t('callsUnit')} />
                        <AiTokenUsageLine
                            inputTokens={summary.today.input_tokens}
                            outputTokens={summary.today.output_tokens}
                            cachedInputTokens={summary.today.cached_input_tokens}
                        />
                    </div>
                    <div className='flex flex-col gap-1'>
                        <AiUsageMeter
                            label={t('monthTokens')}
                            used={summary.this_month.input_tokens + summary.this_month.output_tokens}
                            limit={summary.limits.monthly_token_limit}
                            unit={t('tokensUnit')}
                        />
                        <AiTokenUsageLine
                            inputTokens={summary.this_month.input_tokens}
                            outputTokens={summary.this_month.output_tokens}
                            cachedInputTokens={summary.this_month.cached_input_tokens}
                        />
                    </div>
                    <p className='text-2xs leading-4 text-muted-foreground'>{t('concurrentRuns', { count: summary.limits.concurrent_runs })}</p>
                </div>
            )}
            {hasFailed && (
                <SettingsLoadError title={t('loadError')} isRetrying={missingQueries.some(({ isFetching }) => isFetching)} onRetry={retry} />
            )}
            {!hasFailed && missingQueries.length > 0 && <ListSkeleton label={t('loading')} count={SKELETON_ROW_COUNT} hasClosingLine={false} />}
            {setting.data && credentials.data && <AiUserSettingForm setting={setting.data} credentials={credentials.data} />}
        </Section>
    )
}
