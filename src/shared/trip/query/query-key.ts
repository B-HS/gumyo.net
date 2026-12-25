export const TRIP_QUERY_KEY = {
    TRIP: {
        ALL: ['trip', 'trips'],
        LIST: ['trip', 'trips', 'list'],
        FAVORITES: (userId: string) => ['trip', 'trips', 'favorites', userId] as const,
        DETAIL: (tripId: string) => ['trip', 'trips', 'detail', tripId] as const,
        MEMBERS: (tripId: string) => ['trip', 'trips', 'members', tripId] as const,
        SHARE: (slug: string) => ['trip', 'trips', 'share', slug] as const,
        LIKE: (tripId: string) => ['trip', 'trips', 'like', tripId] as const,
    },
    USER_STATE: {
        ALL: ['trip', 'user-state'],
        TRIP: (tripId: string) => ['trip', 'user-state', tripId] as const,
    },
    COMMUNITY: {
        ALL: ['trip', 'community'],
        COMMENTS: (postId: string) => ['trip', 'community', 'comments', postId] as const,
        POST_LIKE: (postId: string) => ['trip', 'community', 'post-like', postId] as const,
    },
    API_TOKEN: {
        ALL: ['trip', 'api-token'],
        LIST: (userId: string) => ['trip', 'api-token', 'list', userId] as const,
    },
    REPORT: {
        ALL: ['trip', 'report'],
        LIST: (page: number) => ['trip', 'report', 'list', page] as const,
    },
    AI: {
        ALL: ['trip', 'ai'],
        MODELS: (provider: string) => ['trip', 'ai', 'models', provider] as const,
        CONVERSATION: (conversationId: string) => ['trip', 'ai', 'conversation', conversationId] as const,
        JOB: (jobId: string) => ['trip', 'ai', 'job', jobId] as const,
    },
} as const
