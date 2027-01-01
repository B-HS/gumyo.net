import { SITES } from '@shared/constants/site'

/** Where the storage site shows a folder. `null` is the top of the storage. */
export const createStorageFolderHref = (folderId: string | null) =>
    `${SITES.storage.origin}/storage${folderId === null ? '' : `?${new URLSearchParams({ folder: folderId }).toString()}`}`
