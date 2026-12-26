'use client'

import { useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { createFolderApiPath, FOLDER_API_PATH } from '@entities/rbms/folder/folder.query-options'
import { folderItemChangeSchema, type FolderItemInput, type FolderMetaInput, folderSummarySchema } from '@entities/rbms/folder/folder.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { sendRbms } from '@shared/rbms/api/rbms-request'
import { useMutationErrorMessage } from '@shared/rbms/hooks/use-api-error-message'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

type FolderChange<Change> = { folderId: string } & Change

/** Shows no toast. The form shows the failure. */
export const useCreateFolder = () =>
    useToastMutation({
        mutationFn: (input: FolderMetaInput) => sendRbms(FOLDER_API_PATH, createApiDataSchema(folderSummarySchema), { method: 'POST', body: input }),
        invalidate: [RBMS_QUERY_KEY.FOLDER.LIST],
    })

/** Shows no toast. The form shows the failure. */
export const useUpdateFolder = () => {
    const queryClient = useQueryClient()

    return useToastMutation({
        mutationFn: ({ folderId, input }: FolderChange<{ input: Partial<FolderMetaInput> }>) =>
            sendRbms(createFolderApiPath(folderId), createApiDataSchema(folderSummarySchema), { method: 'PATCH', body: input }),
        invalidate: [RBMS_QUERY_KEY.FOLDER.LIST],
        onSuccess: (_folder, { folderId }) => queryClient.invalidateQueries({ queryKey: RBMS_QUERY_KEY.FOLDER.DETAIL(folderId) }),
    })
}

export const useDeleteFolder = () => {
    const queryClient = useQueryClient()

    return useToastMutation({
        mutationFn: async (folderId: string) => {
            await sendRbms(createFolderApiPath(folderId), z.void(), { method: 'DELETE' })
            queryClient.removeQueries({ queryKey: RBMS_QUERY_KEY.FOLDER.DETAIL(folderId) })
        },
        toErrorMessage: useMutationErrorMessage(),
        invalidate: [RBMS_QUERY_KEY.FOLDER.LIST, RBMS_QUERY_KEY.FOLDER.ALL_CONTAINING],
    })
}

export const useReorderFolders = () =>
    useToastMutation({
        mutationFn: (folderIds: string[]) =>
            sendRbms(`${FOLDER_API_PATH}/order`, createApiDataSchema(z.array(folderSummarySchema)), {
                method: 'PUT',
                body: { folder_ids: folderIds },
            }),
        toErrorMessage: useMutationErrorMessage(),
        invalidate: [RBMS_QUERY_KEY.FOLDER.LIST],
    })

/** Saves the whole ordered list, with the name and the description when they are given. The server answers 409 when the folder changed after `baseUpdatedAt`. Shows no toast. */
export const useReplaceFolderItems = () =>
    useToastMutation({
        mutationFn: ({
            folderId,
            items,
            baseUpdatedAt,
            meta,
        }: FolderChange<{ items: FolderItemInput[]; baseUpdatedAt: number; meta?: Partial<FolderMetaInput> }>) =>
            sendRbms(`${createFolderApiPath(folderId)}/items`, createApiDataSchema(folderItemChangeSchema), {
                method: 'PUT',
                body: { items, base_updated_at: baseUpdatedAt, ...meta },
            }),
        invalidate: [RBMS_QUERY_KEY.FOLDER.ALL],
    })

/** Shows no toast. The menu shows the failure. */
export const useAddFolderItems = () =>
    useToastMutation({
        mutationFn: ({ folderId, items }: FolderChange<{ items: FolderItemInput[] }>) =>
            sendRbms(`${createFolderApiPath(folderId)}/items`, createApiDataSchema(folderItemChangeSchema), { method: 'POST', body: { items } }),
        invalidate: [RBMS_QUERY_KEY.FOLDER.ALL],
    })

/** Shows no toast. The menu shows the failure. */
export const useRemoveFolderItems = () =>
    useToastMutation({
        mutationFn: ({ folderId, md5s }: FolderChange<{ md5s: string[] }>) =>
            sendRbms(`${createFolderApiPath(folderId)}/items/remove`, createApiDataSchema(folderItemChangeSchema), {
                method: 'POST',
                body: { md5s },
            }),
        invalidate: [RBMS_QUERY_KEY.FOLDER.ALL],
    })
