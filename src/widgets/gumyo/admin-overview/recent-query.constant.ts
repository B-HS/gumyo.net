import { LOG_SEVERITY } from '@entities/gumyo/log-event/log-event.schema'

export const RECENT_COUNT = 8

export const RECENT_REQUESTS_QUERY = { limit: RECENT_COUNT } as const

export const RECENT_USERS_QUERY = { sort: 'createdAt', order: 'desc', limit: RECENT_COUNT } as const

export const RECENT_ERRORS_QUERY = { severityGte: LOG_SEVERITY.ERROR, limit: RECENT_COUNT } as const
