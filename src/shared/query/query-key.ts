import type { HubQuery } from '@shared/api/hub-url'

const DEFAULT_FOLDER_KEY = 'root'

const createDriveKey = (userId: string) => ['drive', userId] as const
const createDriveFolderKey = (userId: string) => [...createDriveKey(userId), 'folders'] as const
const createDriveAssetKey = (userId: string) => [...createDriveKey(userId), 'assets'] as const

export const QUERY_KEY = {
    AUTH: { SESSION: ['auth', 'session'] },
    VIEWER: {
        ALL: ['viewer'],
        ADMIN_POST_COUNTS: ['viewer', 'admin-post-counts'],
        IMAGES: ['viewer', 'images'],
        COMMENTS: (postId: number) => ['viewer', 'comments', postId] as const,
    },
    BLOG_MESSAGE: {
        PAGE: (userId: string, page: number) => ['message', 'page', userId, page] as const,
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
        USER: createDriveKey,
        FOLDERS: createDriveFolderKey,
        FOLDER_LIST: (userId: string, parentId: string = DEFAULT_FOLDER_KEY) => [...createDriveFolderKey(userId), 'list', parentId] as const,
        FOLDER_TREE: (userId: string) => [...createDriveFolderKey(userId), 'tree'] as const,
        FOLDER_DETAIL: (userId: string, folderId: string) => [...createDriveFolderKey(userId), 'detail', folderId] as const,
        ASSETS: createDriveAssetKey,
        ASSET_LIST: (userId: string, query: HubQuery) => [...createDriveAssetKey(userId), 'list', query] as const,
        ASSET_DETAIL: (userId: string, assetId: number) => [...createDriveAssetKey(userId), 'detail', assetId] as const,
        QUOTA: (userId: string) => [...createDriveKey(userId), 'quota'] as const,
    },
    WEB_RESUME: { DETAIL: ['web-resume', 'detail'] },
} as const
