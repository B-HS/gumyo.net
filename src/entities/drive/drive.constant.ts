import { driveFolderIdSchema } from '@entities/drive/drive.type'

export const DRIVE_API_PATH = {
    FOLDERS: '/api/drive/folders',
    FOLDER: (folderId: string) => `/api/drive/folders/${encodeURIComponent(driveFolderIdSchema.parse(folderId))}`,
    ASSETS: '/api/drive/assets',
    ASSET: (assetId: number) => `/api/drive/assets/${assetId}`,
    ASSET_PREPARE: '/api/drive/assets/prepare',
    QUOTA: '/api/drive/quota',
} as const

/** The `folderId` that lists the files outside every folder. Without a `folderId` the hub lists the files of all folders. */
export const DRIVE_ROOT_FOLDER_ID = 'root'
