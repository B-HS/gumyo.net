import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { folderDetailSchema, folderSummarySchema } from '@entities/rbms/folder/folder.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const FOLDER_API_PATH = '/fe/me/folders'

export const createFolderApiPath = (folderId: string) => `${FOLDER_API_PATH}/${encodeURIComponent(folderId)}`

export const foldersQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.FOLDER.LIST,
        queryFn: () => request(FOLDER_API_PATH, createApiDataSchema(z.array(folderSummarySchema))),
    })

export const folderQueryOptions = (folderId: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.FOLDER.DETAIL(folderId),
        queryFn: () => request(createFolderApiPath(folderId), createApiDataSchema(folderDetailSchema)),
    })

/** Reads the ids of the folders that hold a chart. */
export const foldersContainingQueryOptions = (md5: string, request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.FOLDER.CONTAINING(md5),
        queryFn: () => request(`${FOLDER_API_PATH}/containing/${encodeURIComponent(md5)}`, createApiDataSchema(z.array(z.string()))),
    })
