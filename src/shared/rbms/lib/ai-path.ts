import { createSearch } from '@shared/lib/search-params'

export const AI_PATH = '/ai'

/** The tabs of the AI page in their order. The values are in shared addresses, so do not rename them. */
export const AI_HUB_TABS = ['query', 'profile', 'training', 'recommend', 'goals', 'weekly', 'report', 'habit', 'gauge'] as const

/** `focus` is the weakness key that a tab opens with. */
export const AI_HUB_PARAM = { TAB: 'tab', FOCUS: 'focus' } as const

export type AiHubTab = (typeof AI_HUB_TABS)[number]

export const getAiHubPath = (tab: AiHubTab, focusKey?: string) =>
    `${AI_PATH}${createSearch({ [AI_HUB_PARAM.TAB]: tab, [AI_HUB_PARAM.FOCUS]: focusKey })}`

/** The coach of one own play. */
export const getAiPlayPath = (scoreId: string) => `${AI_PATH}/plays/${encodeURIComponent(scoreId)}`

export const getAiTrainingPath = (chartId: string) => `${AI_PATH}/training/${encodeURIComponent(chartId)}`
