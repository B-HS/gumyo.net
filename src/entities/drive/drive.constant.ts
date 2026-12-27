import { driveFolderIdSchema } from '@entities/drive/drive.type'

export const DRIVE_API_PATH = {
    FOLDERS: '/api/drive/folders',
    FOLDER: (folderId: string) => `/api/drive/folders/${encodeURIComponent(driveFolderIdSchema.parse(folderId))}`,
    ASSETS: '/api/drive/assets',
    ASSET: (assetId: number) => `/api/drive/assets/${assetId}`,
    ITEMS_DELETE: '/api/drive/items/delete',
    ITEMS_MOVE: '/api/drive/items/move',
    ITEMS_VISIBILITY: '/api/drive/items/visibility',
    ASSET_PREPARE: '/api/drive/assets/prepare',
    QUOTA: '/api/drive/quota',
    USAGE: '/api/drive/usage',
} as const

/** How many files and folders one request can delete, move or publish together. */
export const DRIVE_ITEMS_LIMIT = 100

/** The `folderId` that lists the files outside every folder. Without a `folderId` the hub lists the files of all folders. */
export const DRIVE_ROOT_FOLDER_ID = 'root'
