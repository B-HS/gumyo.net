import { z } from 'zod'
import { DRIVE_API_PATH } from '@entities/drive/drive.constant'
import {
    type DriveAssetListQuery,
    type DriveAssetUpdateInput,
    driveAssetDetailSchema,
    driveAssetSchema,
    type DriveFolderCreateInput,
    type DriveFolderUpdateInput,
    driveFolderContentSchema,
    driveFolderDetailSchema,
    driveFolderSchema,
    driveOutcomeSchema,
    driveQuotaSchema,
    type DriveSelection,
} from '@entities/drive/drive.type'
import { createApiDataSchema, createApiPageSchema } from '@shared/api/api-envelope'
import { clientFetch, fetchHub, type HubRequest } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const HUB_PATH_PREFIX = '/api/'

const folderListApiSchema = createApiDataSchema(z.array(driveFolderSchema))
const folderTreeApiSchema = createApiDataSchema(z.array(driveFolderContentSchema))
const folderDetailApiSchema = createApiDataSchema(driveFolderDetailSchema)
const folderApiSchema = createApiDataSchema(driveFolderSchema)
const deletedFolderApiSchema = createApiDataSchema(driveFolderSchema.pick({ id: true }))
const assetPageApiSchema = createApiPageSchema(driveAssetSchema)
const assetDetailApiSchema = createApiDataSchema(driveAssetDetailSchema)
const assetApiSchema = createApiDataSchema(driveAssetSchema)
const deletedAssetApiSchema = createApiDataSchema(driveAssetSchema.pick({ id: true }))
const outcomeApiSchema = createApiDataSchema(driveOutcomeSchema)
const quotaApiSchema = createApiDataSchema(driveQuotaSchema)

type AssetDetailOptions = { request?: HubRequest; isTracked?: boolean }

export const listFolders = (parentId?: string, request = fetchHub) => request(DRIVE_API_PATH.FOLDERS, folderListApiSchema, { parentId })

/** Reads every folder of the visitor at once, by name, with the number and size of the files directly in each. */
export const listFolderTree = (request = fetchHub) => request(DRIVE_API_PATH.FOLDERS, folderTreeApiSchema, { scope: 'all' })

export const getFolderDetail = async (folderId: string, request = fetchHub) => request(DRIVE_API_PATH.FOLDER(folderId), folderDetailApiSchema)

export const createFolder = (input: DriveFolderCreateInput) =>
    clientFetch(createHubUrl(DRIVE_API_PATH.FOLDERS), folderApiSchema, { method: 'POST', body: input })

export const updateFolder = async (folderId: string, input: DriveFolderUpdateInput) =>
    clientFetch(createHubUrl(DRIVE_API_PATH.FOLDER(folderId)), folderApiSchema, { method: 'PATCH', body: input })

export const deleteFolder = async (folderId: string) =>
    clientFetch(createHubUrl(DRIVE_API_PATH.FOLDER(folderId)), deletedFolderApiSchema, { method: 'DELETE' })

export const listAssets = (query: DriveAssetListQuery = {}, request = fetchHub) => request(DRIVE_API_PATH.ASSETS, assetPageApiSchema, query)

/**
 * Reads one file. The hub gives a path of its own for a file that it streams itself, and the result always has a full address.
 * @param options - set `isTracked` to `false` for pages that manage files, so the read does not count as opening the file
 */
export const getAssetDetail = async (assetId: number, { request = fetchHub, isTracked = true }: AssetDetailOptions = {}) => {
    const asset = await request(DRIVE_API_PATH.ASSET(assetId), assetDetailApiSchema, { track: isTracked ? undefined : false })
    return { ...asset, url: asset.url.startsWith(HUB_PATH_PREFIX) ? createHubUrl(asset.url) : asset.url }
}

export const updateAsset = (assetId: number, input: DriveAssetUpdateInput) =>
    clientFetch(createHubUrl(DRIVE_API_PATH.ASSET(assetId)), assetApiSchema, { method: 'PATCH', body: input })

export const deleteAsset = (assetId: number) => clientFetch(createHubUrl(DRIVE_API_PATH.ASSET(assetId)), deletedAssetApiSchema, { method: 'DELETE' })

/** Deletes at most `DRIVE_ITEMS_LIMIT` files and folders. Items that could not be deleted are in `failed`, and nothing is thrown for them. */
export const deleteDriveItems = ({ assetIds, folderIds }: DriveSelection) =>
    clientFetch(createHubUrl(DRIVE_API_PATH.ITEMS_DELETE), outcomeApiSchema, { method: 'POST', body: { assetIds, folderIds } })

/** Moves at most `DRIVE_ITEMS_LIMIT` files and folders into one folder, or to the top level when `targetFolderId` is `null`. */
export const moveDriveItems = ({ assetIds, folderIds, targetFolderId }: DriveSelection & { targetFolderId: string | null }) =>
    clientFetch(createHubUrl(DRIVE_API_PATH.ITEMS_MOVE), outcomeApiSchema, { method: 'POST', body: { assetIds, folderIds, targetFolderId } })

/** Publishes or hides at most `DRIVE_ITEMS_LIMIT` files. */
export const setDriveVisibility = ({ assetIds, isPublic }: { assetIds: number[]; isPublic: boolean }) =>
    clientFetch(createHubUrl(DRIVE_API_PATH.ITEMS_VISIBILITY), outcomeApiSchema, { method: 'POST', body: { assetIds, isPublic } })

export const getQuota = (request = fetchHub) => request(DRIVE_API_PATH.QUOTA, quotaApiSchema)
