import { z } from 'zod'
import { driveAssetSchema, driveFolderSchema, type UploadStatus } from '@entities/drive/drive.type'
import { countSchema, entityIdSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import type { SortOrder } from '@shared/gumyo/lib/list-query'

export const STORAGE_TIER_CODES = ['L1', 'L3'] as const

export type StorageTierCode = (typeof STORAGE_TIER_CODES)[number]

export type StorageTier = 'fast' | 'google-drive'

export const DRIVE_MOVE_ACTIONS = ['promote_l1', 'evict_l1'] as const

export type DriveMoveAction = (typeof DRIVE_MOVE_ACTIONS)[number]

export const ADMIN_DRIVE_ASSET_SORT_KEYS = ['createdAt', 'name', 'size', 'accessCount', 'lastViewedAt'] as const

const TIER_SEPARATOR = ','

const TIER_BY_CODE = { L1: 'fast', L3: 'google-drive' } as const satisfies Record<StorageTierCode, StorageTier>

/** Reads where a file is stored. The hub sends one text such as `L1,L3`, and codes that it no longer uses are left out. */
export const readStorageTiers = (storageTiers: string): StorageTier[] => {
    const codes = storageTiers.split(TIER_SEPARATOR).map((code) => code.trim())
    return STORAGE_TIER_CODES.filter((code) => codes.includes(code)).map((code) => TIER_BY_CODE[code])
}

const ownerSchema = z.object({ userId: z.string(), userEmail: z.string() })

export const adminDriveAssetSchema = driveAssetSchema
    .pick({
        id: true,
        originalName: true,
        mimeType: true,
        sizeBytes: true,
        folderId: true,
        storageTiers: true,
        uploadStatus: true,
        isPublic: true,
        createdAt: true,
    })
    .extend({
        ...ownerSchema.shape,
        folderName: z.string().nullable(),
        accessCount: countSchema,
        lastViewedAt: isoDateStringSchema.nullable(),
    })

export type AdminDriveAsset = z.infer<typeof adminDriveAssetSchema>

export const adminDriveFolderSchema = driveFolderSchema.omit({ updatedAt: true }).extend({
    userEmail: ownerSchema.shape.userEmail,
    path: z.array(driveFolderSchema.pick({ id: true, name: true })),
    assetCount: countSchema,
    totalBytes: countSchema,
})

export type AdminDriveFolder = z.infer<typeof adminDriveFolderSchema>

export const driveMoveSchema = ownerSchema.extend({
    id: entityIdSchema,
    assetId: entityIdSchema,
    originalName: z.string(),
    action: z.string(),
    fromTier: z.string(),
    toTier: z.string(),
    reason: z.string(),
    createdAt: isoDateStringSchema,
})

export type DriveMove = z.infer<typeof driveMoveSchema>

/** What one request did. `left` counts the pictures without a new address, and those in `missing` stay among them. */
export const fileMoveProgressSchema = z.object({ listed: countSchema, moved: countSchema, missing: z.array(z.string()), left: countSchema })

export type FileMoveProgress = z.infer<typeof fileMoveProgressSchema>

export const WRITTEN_ADDRESS_STATES = ['moved', 'renamed', 'unknown'] as const

/** An address in a text that is another one today. `new` is missing when no file is known at the old one. */
export const writtenAddressSchema = z.object({
    place: z.string(),
    id: z.string(),
    title: z.string().nullable(),
    table: z.string(),
    column: z.string(),
    old: z.string(),
    new: z.string().nullable(),
    state: z.enum(WRITTEN_ADDRESS_STATES),
})

export type WrittenAddress = z.infer<typeof writtenAddressSchema>

export type AdminDriveAssetListQuery = {
    page?: number
    limit?: number
    q?: string
    userId?: string
    folderId?: string
    tier?: StorageTierCode
    status?: UploadStatus
    mimeType?: string
    sort?: (typeof ADMIN_DRIVE_ASSET_SORT_KEYS)[number]
    order?: SortOrder
}

export type AdminDriveFolderListQuery = {
    page?: number
    limit?: number
    q?: string
    userId?: string
    parentId?: string
}

/** `from` and `to` are days in Korea, as the address of the list has them. */
export type DriveMoveListQuery = {
    page?: number
    limit?: number
    assetId?: number
    userId?: string
    action?: DriveMoveAction
    from?: string
    to?: string
}
