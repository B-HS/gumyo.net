'use client'

import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import type { FC } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@sharpening/core/components/tabs'
import { updateSearchParams } from '@shared/lib/search-params'
import { AI_HUB_PARAM, AI_HUB_TABS, type AiHubTab } from '@shared/rbms/lib/ai-path'
import { BarStrip } from '@shared/ui/bar-strip'
import { AiActiveProviderPanel } from '@widgets/rbms/ai/ai-active-provider-panel'
import { AiGaugeAdvicePanel } from '@widgets/rbms/ai/ai-gauge-advice-panel'
import { AiGoalPanel } from '@widgets/rbms/ai/ai-goal-panel'
import { AiJudgeHabitPanel } from '@widgets/rbms/ai/ai-judge-habit-panel'
import { AiPracticeFolderPanel } from '@widgets/rbms/ai/ai-practice-folder-panel'
import { AiProfilePanel } from '@widgets/rbms/ai/ai-profile-panel'
import { AiReadyGate } from '@widgets/rbms/ai/ai-ready-gate'
import { AiRecommendPanel } from '@widgets/rbms/ai/ai-recommend-panel'
import { AiReportPanel } from '@widgets/rbms/ai/ai-report-panel'
import { AiTrainingPanel } from '@widgets/rbms/ai/ai-training-panel'
import { AiWeeklyPanel } from '@widgets/rbms/ai/ai-weekly-panel'
import { RecordQueryPanel } from '@widgets/rbms/ai/record-query-panel'

const DEFAULT_TAB = 'query' satisfies AiHubTab

/**
 * The AI features. Asking the records needs a key before anything else, so it stands behind `AiReadyGate`. The others show their numbers without one.
 * The tab and the weakness that it opens with are in the address. Choosing a tab drops the weakness.
 */
export const AiHubTabs: FC = () => {
    const t = useTranslations()
    const searchParams = useSearchParams()
    const requestedTab = searchParams.get(AI_HUB_PARAM.TAB)
    const focusKey = searchParams.get(AI_HUB_PARAM.FOCUS) || null
    const activeTab = AI_HUB_TABS.find((tab) => tab === requestedTab) ?? DEFAULT_TAB

    const handleTabChange = (tab: string) => updateSearchParams({ [AI_HUB_PARAM.TAB]: tab, [AI_HUB_PARAM.FOCUS]: null })

    return (
        <Tabs value={activeTab} onValueChange={handleTabChange}>
            <TabsList asChild aria-label={t('common.nav.ai')} className='bg-card'>
                <BarStrip>
                    {AI_HUB_TABS.map((tab) => (
                        <TabsTrigger key={tab} value={tab}>
                            {t(`pages.ai.hubTab.${tab}`)}
                        </TabsTrigger>
                    ))}
                </BarStrip>
            </TabsList>
            <TabsContent value='query'>
                <AiReadyGate>
                    <AiActiveProviderPanel />
                    <RecordQueryPanel />
                </AiReadyGate>
            </TabsContent>
            <TabsContent value='profile'>
                <AiProfilePanel />
            </TabsContent>
            <TabsContent value='training'>
                <AiTrainingPanel key={focusKey} initialFocusKey={focusKey} />
            </TabsContent>
            <TabsContent value='recommend'>
                <AiRecommendPanel />
                <AiPracticeFolderPanel key={focusKey} initialFocusKey={focusKey} />
            </TabsContent>
            <TabsContent value='goals'>
                <AiGoalPanel />
            </TabsContent>
            <TabsContent value='weekly'>
                <AiWeeklyPanel />
            </TabsContent>
            <TabsContent value='report'>
                <AiReportPanel />
            </TabsContent>
            <TabsContent value='habit'>
                <AiJudgeHabitPanel />
            </TabsContent>
            <TabsContent value='gauge'>
                <AiGaugeAdvicePanel />
            </TabsContent>
        </Tabs>
    )
}
