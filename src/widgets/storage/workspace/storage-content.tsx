import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { redirect } from 'next/navigation'
import type { FC } from 'react'
import { readHubSession } from '@entities/auth/session.server'
import { assetListQueryOptions, folderTreeQueryOptions, quotaQueryOptions } from '@entities/drive/drive.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { getQueryClient } from '@shared/query/query-client'
import { QUERY_KEY } from '@shared/query/query-key'
import { StorageWorkspace } from '@widgets/storage/workspace/storage-workspace.client'
import { createContentQuery, createTreeFilesQuery } from '@widgets/storage/workspace-data/drive-list-query'
import { createFolderHref } from '@widgets/storage/workspace-data/folder-href'

type StorageContentProps = { userId: string; folderId: string | null }

const FIRST_VIEW = { page: 1, sortField: 'created', sortOrder: 'desc', kind: null } as const

/** Reads what the first screen shows. A read that fails is left out, and the browser asks for it again. */
export const StorageContent: FC<StorageContentProps> = async ({ userId, folderId }) => {
    const queryClient = getQueryClient()
    const treeOptions = folderTreeQueryOptions(userId, fetchAsViewer)

    await Promise.all([
        queryClient.prefetchQuery(treeOptions),
        queryClient.prefetchQuery(assetListQueryOptions(userId, createContentQuery({ folderId, ...FIRST_VIEW }), fetchAsViewer)),
        queryClient.prefetchQuery(assetListQueryOptions(userId, createTreeFilesQuery(null), fetchAsViewer)),
        queryClient.prefetchQuery(quotaQueryOptions(userId, fetchAsViewer)),
    ])

    const folders = queryClient.getQueryData(treeOptions.queryKey)
    if (folderId !== null && folders?.every(({ id }) => id !== folderId)) redirect(createFolderHref(null))

    queryClient.setQueryData(QUERY_KEY.AUTH.SESSION, await readHubSession())

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <StorageWorkspace userId={userId} />
        </HydrationBoundary>
    )
}
