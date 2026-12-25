import { DRIVE_ROOT_FOLDER_ID } from '@entities/drive/drive.constant'
import type { DriveAssetListQuery, DriveKind, DriveSortField, DriveSortOrder } from '@entities/drive/drive.type'

type ContentQueryOptions = {
    folderId: string | null
    page: number
    sortField: DriveSortField
    sortOrder: DriveSortOrder
    kind: DriveKind | null
}

const CONTENT_PAGE_SIZE = 20
const TREE_FILES_LIMIT = 100

const toQueryFolderId = (folderId: string | null) => folderId ?? DRIVE_ROOT_FOLDER_ID

/** The server and the browser both build the query here, so the browser finds what the server has read and does not ask again. */
export const createContentQuery = ({ folderId, page, sortField, sortOrder, kind }: ContentQueryOptions): DriveAssetListQuery => ({
    folderId: toQueryFolderId(folderId),
    page,
    limit: CONTENT_PAGE_SIZE,
    sort: sortField,
    order: sortOrder,
    ...(kind !== null && { kind }),
})

export const createTreeFilesQuery = (folderId: string | null): DriveAssetListQuery => ({
    folderId: toQueryFolderId(folderId),
    limit: TREE_FILES_LIMIT,
    sort: 'name',
    order: 'asc',
    thumbnail: false,
})
