import { type QueryKey, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
    createFolder,
    deleteAsset,
    deleteFolder,
    getAssetDetail,
    getFolderDetail,
    getQuota,
    listAssets,
    listFolders,
    updateAsset,
    updateFolder,
} from '@entities/drive/drive.api'
import { type DriveErrorMessageKey, getDriveErrorMessage, isUnauthorizedError } from '@entities/drive/drive.error'
import type { DriveAssetListQuery, DriveAssetUpdateInput, DriveFolderUpdateInput } from '@entities/drive/drive.type'
import type { HubRequest } from '@shared/api/client-fetch'
import { QUERY_KEY } from '@shared/query/query-key'

type DriveSuccessMessageKey = 'folderCreated' | 'renameSuccess' | 'deleteSuccess' | 'visibilityUpdated' | 'moveSuccess'

export type DriveMessageKey = DriveSuccessMessageKey | DriveErrorMessageKey

/** What the drive mutations need from the site: its sentences and where to send a visitor whose login has ended. */
export type DriveMutationContext = {
    userId: string
    getMessage: (key: DriveMessageKey) => string
    onUnauthorized: () => void
}

type DriveMutation<Input, Output> = {
    mutationFn: (input: Input) => Promise<Output>
    getSuccessKey: (input: Input) => DriveSuccessMessageKey
    invalidate: readonly QueryKey[]
}

const LIST_STALE_TIME_MS = 30_000

export const folderListQueryOptions = (userId: string, parentId?: string, request?: HubRequest) =>
    queryOptions({
        queryKey: QUERY_KEY.DRIVE.FOLDER_LIST(userId, parentId),
        queryFn: () => listFolders(parentId, request),
        staleTime: LIST_STALE_TIME_MS,
    })

export const folderDetailQueryOptions = (userId: string, folderId: string, request?: HubRequest) =>
    queryOptions({
        queryKey: QUERY_KEY.DRIVE.FOLDER_DETAIL(userId, folderId),
        queryFn: () => getFolderDetail(folderId, request),
        staleTime: LIST_STALE_TIME_MS,
    })

export const assetListQueryOptions = (userId: string, query: DriveAssetListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: QUERY_KEY.DRIVE.ASSET_LIST(userId, query),
        queryFn: () => listAssets(query, request),
        staleTime: LIST_STALE_TIME_MS,
    })

export const assetDetailQueryOptions = (userId: string, assetId: number, request?: HubRequest) =>
    queryOptions({
        queryKey: QUERY_KEY.DRIVE.ASSET_DETAIL(userId, assetId),
        queryFn: () => getAssetDetail(assetId, request),
        staleTime: LIST_STALE_TIME_MS,
    })

export const quotaQueryOptions = (userId: string, request?: HubRequest) =>
    queryOptions({
        queryKey: QUERY_KEY.DRIVE.QUOTA(userId),
        queryFn: () => getQuota(request),
    })

export const useFolderList = (userId: string, parentId?: string) => useQuery(folderListQueryOptions(userId, parentId))

export const useFolderDetail = (userId: string, folderId: string | null) =>
    useQuery({ ...folderDetailQueryOptions(userId, folderId ?? ''), enabled: folderId !== null })

export const useAssetList = (userId: string, query: DriveAssetListQuery) => useQuery(assetListQueryOptions(userId, query))

export const useAssetDetail = (userId: string, assetId: number | null, isEnabled = true) =>
    useQuery({ ...assetDetailQueryOptions(userId, assetId ?? 0), enabled: assetId !== null && isEnabled })

export const useQuota = (userId: string) => useQuery(quotaQueryOptions(userId))

const useDriveMutation = <Input, Output>(
    { getMessage, onUnauthorized }: DriveMutationContext,
    { mutationFn, getSuccessKey, invalidate }: DriveMutation<Input, Output>,
) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (input: Input) => mutationFn(input),
        networkMode: 'always',
        onSuccess: (_output, input) => {
            toast.success(getMessage(getSuccessKey(input)))
            invalidate.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }))
        },
        onError: (error) => {
            if (isUnauthorizedError(error)) return onUnauthorized()
            toast.error(getDriveErrorMessage(error, getMessage))
        },
    })
}

export const useCreateFolder = (context: DriveMutationContext) =>
    useDriveMutation(context, {
        mutationFn: createFolder,
        getSuccessKey: () => 'folderCreated',
        invalidate: [QUERY_KEY.DRIVE.FOLDERS(context.userId)],
    })

export const useRenameFolder = (context: DriveMutationContext) =>
    useDriveMutation(context, {
        mutationFn: ({ folderId, input }: { folderId: string; input: DriveFolderUpdateInput }) => updateFolder(folderId, input),
        getSuccessKey: () => 'renameSuccess',
        invalidate: [QUERY_KEY.DRIVE.FOLDERS(context.userId)],
    })

export const useDeleteFolder = (context: DriveMutationContext) =>
    useDriveMutation(context, {
        mutationFn: deleteFolder,
        getSuccessKey: () => 'deleteSuccess',
        invalidate: [QUERY_KEY.DRIVE.USER(context.userId)],
    })

export const useMoveFolder = (context: DriveMutationContext) =>
    useDriveMutation(context, {
        mutationFn: ({ folderId, parentId }: { folderId: string; parentId: string | null }) => updateFolder(folderId, { parentId }),
        getSuccessKey: () => 'moveSuccess',
        invalidate: [QUERY_KEY.DRIVE.USER(context.userId)],
    })

export const useUpdateAsset = (context: DriveMutationContext) =>
    useDriveMutation(context, {
        mutationFn: ({ assetId, input }: { assetId: number; input: DriveAssetUpdateInput }) => updateAsset(assetId, input),
        getSuccessKey: ({ input }) => (input.originalName === undefined ? 'visibilityUpdated' : 'renameSuccess'),
        invalidate: [QUERY_KEY.DRIVE.ASSETS(context.userId)],
    })

export const useMoveAsset = (context: DriveMutationContext) =>
    useDriveMutation(context, {
        mutationFn: ({ assetId, folderId }: { assetId: number; folderId: string | null }) => updateAsset(assetId, { folderId }),
        getSuccessKey: () => 'moveSuccess',
        invalidate: [QUERY_KEY.DRIVE.USER(context.userId)],
    })

export const useDeleteAsset = (context: DriveMutationContext) =>
    useDriveMutation(context, {
        mutationFn: deleteAsset,
        getSuccessKey: () => 'deleteSuccess',
        invalidate: [QUERY_KEY.DRIVE.ASSETS(context.userId), QUERY_KEY.DRIVE.QUOTA(context.userId)],
    })
