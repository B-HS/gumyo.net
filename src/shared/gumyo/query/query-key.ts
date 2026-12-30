import type { HubQuery } from '@shared/api/hub-url'
import { QUERY_KEY } from '@shared/query/query-key'

const createResourceKey = (name: string) => {
    const all = [...QUERY_KEY.VIEWER.ALL, 'console', name] as const

    return {
        ALL: all,
        LIST: (query: HubQuery) => [...all, 'list', query] as const,
        DETAIL: (id: string | number) => [...all, 'detail', id] as const,
    }
}

/** Keys of the data that only the console reads. They start with `QUERY_KEY.VIEWER.ALL`, so signing out removes them all. */
export const CONSOLE_QUERY_KEY = {
    USERS: createResourceKey('users'),
    USER_SESSIONS: createResourceKey('user-sessions'),
    API_TOKENS: createResourceKey('api-tokens'),
    API_LIMITS: createResourceKey('api-limits'),
    LOG_EVENTS: createResourceKey('log-events'),
    LOG_STATS: createResourceKey('log-stats'),
    REQUEST_LOGS: createResourceKey('request-logs'),
    METRICS_TOKENS: createResourceKey('metrics-tokens'),
    METRICS_DEVICES: createResourceKey('metrics-devices'),
    METRICS_LOGS: createResourceKey('metrics-logs'),
    METRICS_SERIES: createResourceKey('metrics-series'),
    MAIL_ACCOUNTS: createResourceKey('mail-accounts'),
    MAIL_FOLDERS: createResourceKey('mail-folders'),
    MAIL_SYNC_STATUS: createResourceKey('mail-sync-status'),
    MAIL_SYNC_LOGS: createResourceKey('mail-sync-logs'),
    MAIL_HISTORY_POSITIONS: createResourceKey('mail-history-positions'),
    MAIL_SYNC_SESSIONS: createResourceKey('mail-sync-sessions'),
    MAIL_UPLOADS: createResourceKey('mail-uploads'),
    MAIL_UPLOAD_SUMMARY: createResourceKey('mail-upload-summary'),
    OWN_MAIL_UPLOADS: createResourceKey('own-mail-uploads'),
    RESUMES: createResourceKey('resumes'),
    CALENDAR_EVENTS: createResourceKey('calendar-events'),
    CALENDAR_GROUPS: createResourceKey('calendar-groups'),
    CALENDAR_SUBSCRIPTIONS: createResourceKey('calendar-subscriptions'),
    CALENDAR_DELETED: createResourceKey('calendar-deleted'),
    DRIVE_ASSETS: createResourceKey('drive-assets'),
    DRIVE_FOLDERS: createResourceKey('drive-folders'),
    DRIVE_MOVES: createResourceKey('drive-moves'),
    DRIVE_ADDRESSES: createResourceKey('drive-addresses'),
    SPOTIFY_ACCOUNTS: createResourceKey('spotify-accounts'),
    SPOTIFY_KEYS: createResourceKey('spotify-keys'),
    SPOTIFY_WIDGETS: createResourceKey('spotify-widgets'),
    NOW_PLAYING: createResourceKey('now-playing'),
    WEATHER_KEYS: createResourceKey('weather-keys'),
    WEATHER_LOGS: createResourceKey('weather-logs'),
    WEATHER_CACHE: createResourceKey('weather-cache'),
    AI_CONNECTIONS: createResourceKey('ai-connections'),
    AI_SESSIONS: createResourceKey('ai-sessions'),
    AI_PROMPTS: createResourceKey('ai-prompts'),
    FOLLOWS: createResourceKey('follows'),
    DASHBOARD: createResourceKey('dashboard'),
    MY_OVERVIEW: createResourceKey('my-overview'),
} as const
