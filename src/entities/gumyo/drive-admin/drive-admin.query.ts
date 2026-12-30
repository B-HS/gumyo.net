import { queryOptions } from '@tanstack/react-query'
import {
    deleteAdminDriveAsset,
    listAdminDriveAssets,
    listAdminDriveFolders,
    listDriveMoves,
    listWrittenAddresses,
    moveFiles,
} from '@entities/gumyo/drive-admin/drive-admin.api'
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

export const writtenAddressListQueryOptions = (request?: HubRequest) =>
    queryOptions({
        queryKey: CONSOLE_QUERY_KEY.DRIVE_ADDRESSES.ALL,
        queryFn: () => listWrittenAddresses(request),
    })

/** Copies pictures to their new addresses. The former ones stay open, so this can be done again at any time. */
export const useMoveFiles = () =>
    useConsoleMutation({
        mutationFn: moveFiles,
        successMessage: ({ moved, left }) => (moved > 0 || left === 0 ? '새 주소로 복사했습니다.' : '더 복사할 그림이 없습니다.'),
        toErrorMessage: (error) => getConsoleErrorMessage(error, '복사하다가 멈췄습니다. 다시 누르면 이어서 합니다.'),
        invalidate: [CONSOLE_QUERY_KEY.DRIVE_ADDRESSES.ALL],
    })

/** Deletes a file of any user. The lists are read again too when someone else deleted it first. */
export const useDeleteAdminDriveAsset = () =>
    useConsoleMutation({
        mutationFn: deleteAdminDriveAsset,
        successMessage: '파일을 삭제했습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '파일을 삭제하지 못했습니다.'),
        invalidate: KEYS_WITH_ASSETS,
    })
