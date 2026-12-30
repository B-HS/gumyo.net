import { z } from 'zod'
import {
    type AdminDriveAssetListQuery,
    adminDriveAssetSchema,
    type AdminDriveFolderListQuery,
    adminDriveFolderSchema,
    type DriveMoveListQuery,
    driveMoveSchema,
    fileMoveProgressSchema,
    writtenAddressSchema,
} from '@entities/gumyo/drive-admin/drive-admin.schema'
import { createApiDataSchema, createApiPageSchema } from '@shared/api/api-envelope'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { toKstRange } from '@shared/gumyo/lib/date-range'

const ADMIN_ASSETS_PATH = '/api/drive/admin/assets'
const ADMIN_FOLDERS_PATH = '/api/drive/admin/folders'
const ADMIN_MOVES_PATH = '/api/drive/admin/lifecycle-logs'
const ADMIN_FILES_PATH = '/api/drive/admin/files'

const assetPageApiSchema = createApiPageSchema(adminDriveAssetSchema)
const folderPageApiSchema = createApiPageSchema(adminDriveFolderSchema)
const movePageApiSchema = createApiPageSchema(driveMoveSchema)
const fileMoveApiSchema = createApiDataSchema(fileMoveProgressSchema)
const writtenAddressApiSchema = createApiDataSchema(z.object({ addresses: z.array(writtenAddressSchema) })).transform(({ addresses }) => addresses)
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

/** Lists every text that has an address of a file which is another one today. */
export const listWrittenAddresses = (request = fetchHub) => request(`${ADMIN_FILES_PATH}/addresses`, writtenAddressApiSchema)

/**
 * Copies the pictures to their new addresses. One request only does what fits into an answer, so this asks until nothing moves any more.
 * @returns how many files were listed and moved by all requests, and what is left after the last one
 */
export const moveFiles = async () => {
    const total = { listed: 0, moved: 0 }
    while (true) {
        const { listed, moved, missing, left } = await clientFetch(createHubUrl(`${ADMIN_FILES_PATH}/move`), fileMoveApiSchema, { method: 'POST' })
        total.listed += listed
        total.moved += moved
        if (moved === 0) return { ...total, missing, left }
    }
}
