import type { DriveAsset, DriveFolder, DriveFolderContent } from '@entities/drive/drive.type'

const TIMESTAMP = '2026-12-01T00:00:00.000Z'

export const createDriveFolder = (changes: Partial<DriveFolder> = {}): DriveFolder => ({
    id: 'folder-1',
    userId: 'u1',
    parentId: null,
    name: 'Documents',
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    ...changes,
})

export const createDriveFolderContent = (changes: Partial<DriveFolderContent> = {}): DriveFolderContent => ({
    ...createDriveFolder(),
    assetCount: 0,
    sizeBytes: 0,
    ...changes,
})

export const createDriveAsset = (changes: Partial<DriveAsset> = {}): DriveAsset => ({
    id: 42,
    originalName: 'photo.jpg',
    mimeType: 'image/jpeg',
    kind: 'image',
    sizeBytes: 1000,
    folderId: null,
    isPublic: false,
    publicUrl: null,
    storageTiers: 'L1',
    uploadStatus: 'ready',
    thumbnail: null,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    ...changes,
})
