import type { HubQuery } from '@shared/api/hub-url'

const createDriveKey = (userId: string) => ['drive', userId] as const
const createDriveFolderKey = (userId: string) => [...createDriveKey(userId), 'folders'] as const
const createDriveAssetKey = (userId: string) => [...createDriveKey(userId), 'assets'] as const

const JAPANESE_RESUME_KEY = ['viewer', 'japanese-resume'] as const

const HUB_MEMO_CONNECTION_KEY = ['viewer', 'memo', 'connections'] as const

const MAILBOX_FOLDER_KEY = ['mailbox', 'folders'] as const
const MAILBOX_MESSAGE_KEY = ['mailbox', 'messages'] as const

export const QUERY_KEY = {
    AUTH: { SESSION: ['auth', 'session'] },
    VIEWER: {
        ALL: ['viewer'],
        ADMIN_POST_COUNTS: ['viewer', 'admin-post-counts'],
        IMAGES: ['viewer', 'images'],
        COMMENTS: (postId: number) => ['viewer', 'comments', postId] as const,
    },
    BLOG_MESSAGE: {
        TIMELINE: (query: HubQuery) => ['message', 'timeline', query] as const,
    },
    AI: {
        ALL: ['ai'],
        PROVIDERS: ['ai', 'providers'],
        MODELS: (provider: string) => ['ai', 'models', provider] as const,
    },
    HUB_CALENDAR: {
        ALL: ['calendar'],
        EVENTS: {
            ALL: ['calendar', 'events'],
            RANGE: (startDate: string, endDate: string) => ['calendar', 'events', startDate, endDate] as const,
        },
        SOURCE_EVENTS: {
            ALL: ['calendar', 'source-events'],
            LIST: (query: HubQuery) => ['calendar', 'source-events', 'list', query] as const,
            DETAIL: (eventId: string) => ['calendar', 'source-events', 'detail', eventId] as const,
        },
        GROUPS: ['calendar', 'groups'],
        SUBSCRIPTION: ['calendar', 'subscription'],
    },
    DRIVE: {
        ALL: ['drive'],
        UPLOAD_LIMITS: ['drive', 'upload-limits'],
        USER: createDriveKey,
        FOLDERS: createDriveFolderKey,
        FOLDER_TREE: (userId: string) => [...createDriveFolderKey(userId), 'tree'] as const,
        ASSETS: createDriveAssetKey,
        ASSET_LIST: (userId: string, query: HubQuery) => [...createDriveAssetKey(userId), 'list', query] as const,
        ASSET_DETAIL: (userId: string, assetId: number) => [...createDriveAssetKey(userId), 'detail', assetId] as const,
        QUOTA: (userId: string) => [...createDriveKey(userId), 'quota'] as const,
        KIND_USAGE: (userId: string) => [...createDriveKey(userId), 'kind-usage'] as const,
    },
    HUB_ARTICLE: { BOOKMARKS: ['viewer', 'articles', 'bookmarks'] },
    HUB_MEMO: {
        /** What pages are connected to, and which pages something is connected to. */
        CONNECTIONS: HUB_MEMO_CONNECTION_KEY,
        CONNECTIONS_OF: (pageId: string) => [...HUB_MEMO_CONNECTION_KEY, 'page', pageId] as const,
        CONNECTED_PAGES: (kind: string, targets: readonly string[]) => [...HUB_MEMO_CONNECTION_KEY, kind, targets] as const,
        FOUND: (words: string) => ['viewer', 'memo', 'found', words] as const,
    },
    JAPANESE_RESUME: {
        ALL: JAPANESE_RESUME_KEY,
        LIST: [...JAPANESE_RESUME_KEY, 'list'],
        CONTENTS: [...JAPANESE_RESUME_KEY, 'contents'],
        DETAIL: (id: number) => [...JAPANESE_RESUME_KEY, 'detail', id] as const,
    },
    MAILBOX: {
        ACCOUNTS: ['mailbox', 'accounts'],
        PROVIDERS: ['mailbox', 'providers'],
        FOLDERS: {
            ALL: MAILBOX_FOLDER_KEY,
            LIST: (accountId: number | undefined) => [...MAILBOX_FOLDER_KEY, accountId] as const,
        },
        MESSAGES: {
            ALL: MAILBOX_MESSAGE_KEY,
            LISTS: [...MAILBOX_MESSAGE_KEY, 'list'],
            LIST: (query: HubQuery) => [...MAILBOX_MESSAGE_KEY, 'list', query] as const,
            SEARCHES: [...MAILBOX_MESSAGE_KEY, 'search'],
            SEARCH: (query: HubQuery) => [...MAILBOX_MESSAGE_KEY, 'search', query] as const,
            DETAILS: [...MAILBOX_MESSAGE_KEY, 'detail'],
            DETAIL: (messageId: number | undefined) => [...MAILBOX_MESSAGE_KEY, 'detail', messageId] as const,
            BODY: (messageId: number | undefined) => [...MAILBOX_MESSAGE_KEY, 'body', messageId] as const,
            THREADS: [...MAILBOX_MESSAGE_KEY, 'thread'],
            THREAD: (accountId: number | undefined, threadId: string | null | undefined) =>
                [...MAILBOX_MESSAGE_KEY, 'thread', accountId, threadId] as const,
            SENDERS: [...MAILBOX_MESSAGE_KEY, 'senders'],
            SENDER_DOMAIN: (query: HubQuery) => [...MAILBOX_MESSAGE_KEY, 'sender-domain', query] as const,
        },
        SYNC_STATUS: (accountId: number | undefined) => ['mailbox', 'sync-status', accountId] as const,
    },
    WEB_RESUME: { DETAIL: ['web-resume', 'detail'] },
} as const
