import { z } from 'zod'
import { DRIVE_API_PATH } from '@entities/drive/drive.constant'
import {
    type DriveAssetListQuery,
    type DriveAssetUpdateInput,
    driveAssetDetailSchema,
    driveAssetSchema,
    type DriveFolderCreateInput,
    type DriveFolderUpdateInput,
    driveFolderDetailSchema,
    driveFolderSchema,
    driveQuotaSchema,
} from '@entities/drive/drive.type'
import { createApiDataSchema, createApiPageSchema } from '@shared/api/api-envelope'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const HUB_PATH_PREFIX = '/api/'

const folderListApiSchema = createApiDataSchema(z.array(driveFolderSchema))
const folderDetailApiSchema = createApiDataSchema(driveFolderDetailSchema)
const createdFolderApiSchema = createApiDataSchema(driveFolderSchema.omit({ createdAt: true, updatedAt: true }))
const changedFolderApiSchema = createApiDataSchema(driveFolderSchema.pick({ id: true }))
const assetPageApiSchema = createApiPageSchema(driveAssetSchema)
const assetDetailApiSchema = createApiDataSchema(driveAssetDetailSchema)
const changedAssetApiSchema = createApiDataSchema(driveAssetSchema.pick({ id: true }))
const quotaApiSchema = createApiDataSchema(driveQuotaSchema)

export const listFolders = (parentId?: string, request = fetchHub) => request(DRIVE_API_PATH.FOLDERS, folderListApiSchema, { parentId })

export const getFolderDetail = async (folderId: string, request = fetchHub) => request(DRIVE_API_PATH.FOLDER(folderId), folderDetailApiSchema)

export const createFolder = (input: DriveFolderCreateInput) =>
    clientFetch(createHubUrl(DRIVE_API_PATH.FOLDERS), createdFolderApiSchema, { method: 'POST', body: input })

export const updateFolder = async (folderId: string, input: DriveFolderUpdateInput) =>
    clientFetch(createHubUrl(DRIVE_API_PATH.FOLDER(folderId)), changedFolderApiSchema, { method: 'PATCH', body: input })

export const deleteFolder = async (folderId: string) =>
    clientFetch(createHubUrl(DRIVE_API_PATH.FOLDER(folderId)), changedFolderApiSchema, { method: 'DELETE' })

export const listAssets = (query: DriveAssetListQuery = {}, request = fetchHub) => request(DRIVE_API_PATH.ASSETS, assetPageApiSchema, query)

/** Reads one file. The hub gives a path of its own for a file that it streams itself, and the result always has a full address. */
export const getAssetDetail = async (assetId: number, request = fetchHub) => {
    const asset = await request(DRIVE_API_PATH.ASSET(assetId), assetDetailApiSchema)
    return { ...asset, url: asset.url.startsWith(HUB_PATH_PREFIX) ? createHubUrl(asset.url) : asset.url }
}

export const updateAsset = (assetId: number, input: DriveAssetUpdateInput) =>
    clientFetch(createHubUrl(DRIVE_API_PATH.ASSET(assetId)), changedAssetApiSchema, { method: 'PATCH', body: input })

export const deleteAsset = (assetId: number) => clientFetch(createHubUrl(DRIVE_API_PATH.ASSET(assetId)), changedAssetApiSchema, { method: 'DELETE' })

export const getQuota = (request = fetchHub) => request(DRIVE_API_PATH.QUOTA, quotaApiSchema)
