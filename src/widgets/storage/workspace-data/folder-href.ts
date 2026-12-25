import { driveFolderIdSchema } from '@entities/drive/drive.type'
import { createSearch, readFirstParam } from '@shared/lib/search-params'
import { FOLDER_PARAM, WORKSPACE_PATH } from '@shared/storage/constants/site'

export const createFolderHref = (folderId: string | null) => `${WORKSPACE_PATH}${createSearch({ [FOLDER_PARAM]: folderId })}`

/** Reads the folder of the address. A value that cannot be a folder ID counts as the top level. */
export const parseFolderParam = (value: string | string[] | null | undefined) =>
    driveFolderIdSchema.safeParse(readFirstParam(value ?? undefined)).data ?? null
