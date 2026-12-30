import { queryOptions } from '@tanstack/react-query'
import { deleteAdminDriveAsset, listAdminDriveAssets, listAdminDriveFolders, listDriveMoves } from '@entities/gumyo/drive-admin/drive-admin.api'
import type { AdminDriveAssetListQuery, AdminDriveFolderListQuery, DriveMoveListQuery } from '@entities/gumyo/drive-admin/drive-admin.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

const KEYS_WITH_ASSETS = [CONSOLE_QUERY_KEY.DRIVE_ASSETS.ALL, CONSOLE_QUERY_KEY.DRIVE_FOLDERS.ALL, CONSOLE_QUERY_KEY.DRIVE_MOVES.ALL]

export const adminDriveAssetListQueryOptions = (query: AdminDriveAssetListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.DRIVE_ASSETS.LIST(query),
        queryFn: () => listAdminDriveAssets(query, request),
    })

export const adminDriveFolderListQueryOptions = (query: AdminDriveFolderListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.DRIVE_FOLDERS.LIST(query),
        queryFn: () => listAdminDriveFolders(query, request),
    })

export const driveMoveListQueryOptions = (query: DriveMoveListQuery, request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.DRIVE_MOVES.LIST(query),
        queryFn: () => listDriveMoves(query, request),
    })

/** Deletes a file of any user. The lists are read again too when someone else deleted it first. */
export const useDeleteAdminDriveAsset = () =>
    useConsoleMutation({
        mutationFn: deleteAdminDriveAsset,
        successMessage: '파일을 삭제했습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '파일을 삭제하지 못했습니다.'),
        invalidate: KEYS_WITH_ASSETS,
    })
