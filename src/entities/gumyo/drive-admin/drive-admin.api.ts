import {
    type AdminDriveAssetListQuery,
    adminDriveAssetSchema,
    type AdminDriveFolderListQuery,
    adminDriveFolderSchema,
    type DriveMoveListQuery,
    driveMoveSchema,
} from '@entities/gumyo/drive-admin/drive-admin.schema'
import { createApiDataSchema, createApiPageSchema } from '@shared/api/api-envelope'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { toKstRange } from '@shared/gumyo/lib/date-range'

const ADMIN_ASSETS_PATH = '/api/drive/admin/assets'
const ADMIN_FOLDERS_PATH = '/api/drive/admin/folders'
const ADMIN_MOVES_PATH = '/api/drive/admin/lifecycle-logs'

const assetPageApiSchema = createApiPageSchema(adminDriveAssetSchema)
const folderPageApiSchema = createApiPageSchema(adminDriveFolderSchema)
const movePageApiSchema = createApiPageSchema(driveMoveSchema)
const deletedAssetApiSchema = createApiDataSchema(adminDriveAssetSchema.pick({ id: true }))

/** Lists the files of every user. A file that is in both places is found by either `tier`. */
export const listAdminDriveAssets = (query: AdminDriveAssetListQuery = {}, request = fetchHub) =>
    request(ADMIN_ASSETS_PATH, assetPageApiSchema, query)

export const listAdminDriveFolders = (query: AdminDriveFolderListQuery = {}, request = fetchHub) =>
    request(ADMIN_FOLDERS_PATH, folderPageApiSchema, query)

/** Lists the files that were moved between the fast storage and Google Drive. */
export const listDriveMoves = ({ from, to, ...query }: DriveMoveListQuery = {}, request = fetchHub) =>
    request(ADMIN_MOVES_PATH, movePageApiSchema, { ...query, ...toKstRange({ from, to }) })

export const deleteAdminDriveAsset = (assetId: number) =>
    clientFetch(createHubUrl(`${ADMIN_ASSETS_PATH}/${assetId}`), deletedAssetApiSchema, { method: 'DELETE' })
