import { z } from 'zod'
import { countSchema, createPathIdSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'

const FOLDER_ID_MAX_LENGTH = 36

/** Checks a folder ID before it goes into a request path, because the ID can come from the address that a visitor opened. */
export const driveFolderIdSchema = createPathIdSchema(FOLDER_ID_MAX_LENGTH)

export const driveFolderSchema = z.object({
    id: z.string(),
    userId: z.string(),
    parentId: z.string().nullable(),
    name: z.string(),
    createdAt: isoDateStringSchema,
    updatedAt: isoDateStringSchema,
})

export type DriveFolder = z.infer<typeof driveFolderSchema>

export const driveFolderDetailSchema = driveFolderSchema
    .omit({ userId: true })
    .extend({ breadcrumb: z.array(driveFolderSchema.pick({ id: true, name: true })) })

export type DriveFolderDetail = z.infer<typeof driveFolderDetailSchema>

export type DriveFolderCreateInput = Pick<DriveFolder, 'name'> & Partial<Pick<DriveFolder, 'parentId'>>

export type DriveFolderUpdateInput = Partial<Pick<DriveFolder, 'name' | 'parentId'>>

const uploadStatusSchema = z.enum(['preparing', 'uploading', 'ready', 'failed'])

export type UploadStatus = z.infer<typeof uploadStatusSchema>

export const driveAssetSchema = z.object({
    id: entityIdSchema,
    originalName: z.string(),
    mimeType: z.string(),
    sizeBytes: countSchema,
    folderId: z.string().nullable(),
    isPublic: z.boolean(),
    storageTiers: z.string(),
    uploadStatus: uploadStatusSchema,
    thumbnail: z.string().nullable(),
    createdAt: isoDateStringSchema,
    updatedAt: isoDateStringSchema,
})

export type DriveAsset = z.infer<typeof driveAssetSchema>

export const driveAssetDetailSchema = driveAssetSchema.extend({
    fileHash: z.string(),
    url: z.string(),
    lastViewedAt: isoDateStringSchema.nullable(),
})

export type DriveAssetDetail = z.infer<typeof driveAssetDetailSchema>

export type DriveAssetUpdateInput = Partial<Pick<DriveAsset, 'originalName' | 'isPublic' | 'folderId'>>

export const driveQuotaSchema = z.object({
    used: z.number(),
    total: z.number(),
    remaining: z.number(),
})

export type DriveQuota = z.infer<typeof driveQuotaSchema>

export type DriveItem = { kind: 'folder'; data: DriveFolder } | { kind: 'asset'; data: DriveAsset }

export type DriveSortField = 'created' | 'name' | 'size'

export type DriveSortOrder = 'asc' | 'desc'

export type DriveAssetListQuery = {
    folderId?: string
    page?: number
    limit?: number
    sort?: DriveSortField
    order?: DriveSortOrder
    mimeType?: string
}
