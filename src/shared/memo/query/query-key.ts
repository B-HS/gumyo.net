import { QUERY_KEY } from '@shared/query/query-key'

/** Personal data starts with `viewer` so that the shared sign-out clears it. */
export const MEMO_QUERY_KEY = {
    BLOCKS: (pageId: string, revision: number) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'blocks', pageId, revision] as const,
    /** The places that point to a page. */
    BACKLINKS: (pageId: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'backlinks', pageId] as const,
    TAG_REMOVAL: (name: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'tag-removal', name] as const,
    VAULT: (keyId: string | null) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'vault', keyId] as const,
    FILTERED: (filter: unknown) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'filtered', filter] as const,
    /** Every list of files, whatever kind it shows. */
    FILES: [...QUERY_KEY.VIEWER.ALL, 'memo', 'files'] as const,
    FILES_OF: (kind: string | null) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'files', kind] as const,
    /** What the user has published. */
    PUBLICATIONS: [...QUERY_KEY.VIEWER.ALL, 'memo', 'publications'] as const,
    /** How often a published page was opened. */
    VISITS: (pageId: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'visits', pageId] as const,
    /** Who may see a page. */
    ACCESS: (pageId: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'access', pageId] as const,
    /** The invites that the user got. */
    RECEIVED_INVITES: [...QUERY_KEY.VIEWER.ALL, 'memo', 'received-invites'] as const,
    /** What people say about a page. */
    THREADS: (pageId: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'threads', pageId] as const,
    THREADS_OF: (pageId: string, state: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'threads', pageId, state] as const,
    THREAD: (threadId: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'thread', threadId] as const,
    /** The buttons and automations of a page. */
    AUTOMATIONS: (pageId: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'automations', pageId] as const,
    /** The quick notes with an address in their text. */
    QUICK_NOTES_ABOUT: (url: string | null) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'quick-notes-about', url] as const,
    /** The texts that are on this device. */
    KEPT_BODIES: [...QUERY_KEY.VIEWER.ALL, 'memo', 'kept-bodies'] as const,
    /** The newest apps for iPhone and Mac. */
    APP_BUILDS: [...QUERY_KEY.VIEWER.ALL, 'memo', 'app-builds'] as const,
    WEBHOOKS: [...QUERY_KEY.VIEWER.ALL, 'memo', 'webhooks'] as const,
    /** What was sent to a webhook. */
    DELIVERIES: (webhookId: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'deliveries', webhookId] as const,
    /** Every shelf of what the user was told. */
    NOTIFICATIONS: [...QUERY_KEY.VIEWER.ALL, 'memo', 'notifications'] as const,
    NOTIFICATIONS_OF: (shelf: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'notifications', shelf] as const,
    /** The browsers and apps that can be told of something. */
    DEVICES: [...QUERY_KEY.VIEWER.ALL, 'memo', 'devices'] as const,
    /** Whether this browser is one of them. */
    PUSH_STATUS: [...QUERY_KEY.VIEWER.ALL, 'memo', 'push-status'] as const,
    /** What is still to ring. */
    SCHEDULES: [...QUERY_KEY.VIEWER.ALL, 'memo', 'schedules'] as const,
    /** Whether the calendar shows up among the memos, and the events in it. */
    CALENDAR: [...QUERY_KEY.VIEWER.ALL, 'memo', 'calendar'] as const,
    CALENDAR_USE: [...QUERY_KEY.VIEWER.ALL, 'memo', 'calendar', 'use'] as const,
    EVENTS: [...QUERY_KEY.VIEWER.ALL, 'memo', 'calendar', 'events'] as const,
    EVENTS_OF: (startDate: string, endDate: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'calendar', 'events', startDate, endDate] as const,
    EVENT: (uid: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'calendar', 'event', uid] as const,
    EVENT_SEARCH: (words: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'calendar', 'search', words] as const,
    /** What a search finds in the storage, and one of its files. */
    TRANSCRIPT: (fileId: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'transcript', fileId] as const,
    STORED_FILES: (words: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'stored-files', words] as const,
    STORED_FILE: (assetId: number) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'stored-file', assetId] as const,
    EVENT_GROUPS: [...QUERY_KEY.VIEWER.ALL, 'memo', 'calendar', 'groups'] as const,
    /** The conversations about the memos. */
    ASKS: [...QUERY_KEY.VIEWER.ALL, 'memo', 'asks'] as const,
    ASK_MESSAGES: (askId: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'ask-messages', askId] as const,
    /** The picture of a diagram that is written as code. */
    DIAGRAM: (code: string, isDark: boolean) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'diagram', code, isDark] as const,
    /** How the memos are prepared for questions. */
    INDEX: [...QUERY_KEY.VIEWER.ALL, 'memo', 'index'] as const,
    /** The models that answer on this computer. The key of the server is left out. */
    LOCAL_MODELS: (address: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'local-models', address] as const,
    HISTORY: (pageId: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'history', pageId] as const,
    VERSION: (pageId: string, versionId: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'version', pageId, versionId] as const,
    COMPARISON: (pageId: string, versionId: string, earlierId: string | null) =>
        [...QUERY_KEY.VIEWER.ALL, 'memo', 'comparison', pageId, versionId, earlierId] as const,
    AUTHORS: (pageId: string, versionId: string, count: number) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'authors', pageId, versionId, count] as const,
    /** What the hub works out for the rows of a source, and for one row. */
    HUB_VALUES: (sourceId: string, propertyIds: readonly string[], version: number) =>
        [...QUERY_KEY.VIEWER.ALL, 'memo', 'hub-values', sourceId, propertyIds, version] as const,
    ROW_VALUES: (pageId: string, version: number) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'row-values', pageId, version] as const,
    KEPT_VALUES: (sourceId: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'kept-values', sourceId] as const,
    RELATED_ROWS: (pageId: string, propertyId: string, version: number) =>
        [...QUERY_KEY.VIEWER.ALL, 'memo', 'related-rows', pageId, propertyId, version] as const,
    FORMULA_CHECK: (sourceId: string, expression: string, pageId: string | null) =>
        [...QUERY_KEY.VIEWER.ALL, 'memo', 'formula-check', sourceId, expression, pageId] as const,
    /** The maps of Apple, and the places that they know by a name. */
    APPLE_MAPS: [...QUERY_KEY.VIEWER.ALL, 'memo', 'apple-maps'] as const,
    PLACES_CALLED: (name: string, locale: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'places-called', name, locale] as const,
    PLACE: (placeId: string, locale: string) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'place', placeId, locale] as const,
    SEARCH: (words: string, filter: unknown, sort: unknown) => [...QUERY_KEY.VIEWER.ALL, 'memo', 'search', words, filter, sort] as const,
} as const
