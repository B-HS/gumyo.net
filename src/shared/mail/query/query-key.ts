import { QUERY_KEY } from '@shared/query/query-key'

const AI_SESSION_KEY = [...QUERY_KEY.VIEWER.ALL, 'mail', 'ai-sessions'] as const

/** Personal data starts with `viewer` so that the shared sign-out clears it. */
export const MAIL_QUERY_KEY = {
    AI_SESSION: {
        ALL: AI_SESSION_KEY,
        LIST: (featureKey: string) => [...AI_SESSION_KEY, 'list', featureKey] as const,
        MESSAGES: (sessionId: string) => [...AI_SESSION_KEY, 'messages', sessionId] as const,
    },
} as const
