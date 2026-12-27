import { z } from 'zod'
import { countSchema, createPathIdSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'

const FOLDER_ID_MAX_LENGTH = 36
const DRIVE_KINDS = ['image', 'document', 'video', 'audio', 'archive', 'other'] as const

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

/** A folder with what is directly in it. The folders below are not counted. */
export const driveFolderContentSchema = driveFolderSchema.extend({ assetCount: countSchema, sizeBytes: countSchema })

export type DriveFolderContent = z.infer<typeof driveFolderContentSchema>

const folderPathSchema = z.array(driveFolderSchema.pick({ id: true, name: true }))

export type DriveFolderCreateInput = Pick<DriveFolder, 'name'> & Partial<Pick<DriveFolder, 'parentId'>>

export type DriveFolderUpdateInput = Partial<Pick<DriveFolder, 'name' | 'parentId'>>

const driveKindSchema = z.enum(DRIVE_KINDS)

/** Space that the files of one kind take. An upload that has not ended counts for the space but not for the files. */
export const driveKindUsageSchema = z.object({ kind: driveKindSchema, count: countSchema, sizeBytes: countSchema })

export type DriveKindUsage = z.infer<typeof driveKindUsageSchema>

export type DriveKind = z.infer<typeof driveKindSchema>

const uploadStatusSchema = z.enum(['preparing', 'uploading', 'ready', 'failed'])

export type UploadStatus = z.infer<typeof uploadStatusSchema>

export const driveAssetSchema = z.object({
    id: entityIdSchema,
    originalName: z.string(),
    mimeType: z.string(),
    kind: driveKindSchema,
    sizeBytes: countSchema,
    folderId: z.string().nullable(),
    folderPath: folderPathSchema.optional(),
    isPublic: z.boolean(),
    publicUrl: z.string().nullable(),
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
    accessCount: countSchema,
    lastViewedAt: isoDateStringSchema.nullable(),
})

export type DriveAssetDetail = z.infer<typeof driveAssetDetailSchema>

export type DriveAssetUpdateInput = Partial<Pick<DriveAsset, 'originalName' | 'isPublic' | 'folderId'>>

const driveUploadLimitsSchema = z.object({ maxFileBytes: countSchema, blockedExtensions: z.array(z.string()) })

export type DriveUploadLimits = z.infer<typeof driveUploadLimitsSchema>

export const driveQuotaSchema = z.object({
    used: z.number(),
    total: z.number(),
    remaining: z.number(),
    limits: driveUploadLimitsSchema,
})

export type DriveQuota = z.infer<typeof driveQuotaSchema>

export type DriveItem = { kind: 'folder'; data: DriveFolder } | { kind: 'asset'; data: DriveAsset }

const driveItemRefSchema = z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('asset'), id: entityIdSchema }),
    z.object({ kind: z.literal('folder'), id: z.string() }),
])

/** What became of every item of a request that changes several at once. The request succeeds even when some items fail. */
export const driveOutcomeSchema = z.object({
    done: z.array(driveItemRefSchema),
    failed: z.array(driveItemRefSchema.and(z.object({ code: z.string() }))),
})

export type DriveOutcome = z.infer<typeof driveOutcomeSchema>

export type DriveSelection = { assetIds: number[]; folderIds: string[] }

export type DriveSortField = 'created' | 'updated' | 'name' | 'size'

export type DriveSortOrder = 'asc' | 'desc'

export type DriveAssetListQuery = {
    folderId?: string
    page?: number
    limit?: number
    sort?: DriveSortField
    order?: DriveSortOrder
    mimeType?: string
    kind?: DriveKind
    q?: string
    uploadStatus?: UploadStatus
    isPublic?: boolean
    thumbnail?: boolean
}
