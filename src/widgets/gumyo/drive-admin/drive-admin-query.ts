import { z } from 'zod'
import type { UploadStatus } from '@entities/drive/drive.type'
import { ADMIN_DRIVE_ASSET_SORT_KEYS, DRIVE_MOVE_ACTIONS, STORAGE_TIER_CODES } from '@entities/gumyo/drive-admin/drive-admin.schema'
import { createEnumParam, dateParam, pageParam, SORT_ORDERS, textParam } from '@shared/gumyo/lib/list-query'

export const DRIVE_ASSET_LIST_PATH = '/admin/drive/assets'
export const DRIVE_FOLDER_LIST_PATH = '/admin/drive/folders'
export const DRIVE_MOVE_LIST_PATH = '/admin/drive/lifecycle-logs'

/** Longest search word that the hub accepts. */
export const DRIVE_SEARCH_MAX_LENGTH = 100

export const UPLOAD_STATUSES = ['preparing', 'uploading', 'ready', 'failed'] as const satisfies readonly UploadStatus[]

const MAX_ASSET_ID = 2 ** 31 - 1

const searchParam = z.string().trim().min(1).max(DRIVE_SEARCH_MAX_LENGTH).optional().catch(undefined)
const assetIdParam = z.string().transform(Number).pipe(z.number().int().positive().max(MAX_ASSET_ID)).optional().catch(undefined)

/** Conditions in the address of the files of every user. */
export const driveAssetListSchema = z.object({
    q: searchParam,
    tier: createEnumParam(STORAGE_TIER_CODES),
    status: createEnumParam(UPLOAD_STATUSES),
    userId: textParam,
    folderId: textParam,
    sort: createEnumParam(ADMIN_DRIVE_ASSET_SORT_KEYS),
    order: createEnumParam(SORT_ORDERS),
    page: pageParam,
})

/** Conditions in the address of the folders of every user. */
export const driveFolderListSchema = z.object({ q: searchParam, userId: textParam, page: pageParam })

/** Conditions in the address of the files that were moved between the two places. */
export const driveMoveListSchema = z.object({
    action: createEnumParam(DRIVE_MOVE_ACTIONS),
    from: dateParam,
    to: dateParam,
    userId: textParam,
    assetId: assetIdParam,
    page: pageParam,
})
