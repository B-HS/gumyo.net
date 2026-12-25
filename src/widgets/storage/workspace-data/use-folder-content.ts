'use client'

import { type QueryKey, useQuery } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useEffectEvent } from 'react'
import { toast } from 'sonner'
import { listChildFolders } from '@entities/drive/drive.folder'
import { assetListQueryOptions, useFolderTree } from '@entities/drive/drive.query'
import type { DriveAsset, DriveFolderContent, DriveItem } from '@entities/drive/drive.type'
import { sortFolders } from '@features/storage/folder-data/folder-data'
import { selectFolderView, useStorageStore } from '@features/storage/store/storage-store'
import { FOLDER_PARAM } from '@shared/storage/constants/site'
import { createContentQuery } from '@widgets/storage/workspace-data/drive-list-query'
import { parseFolderParam } from '@widgets/storage/workspace-data/folder-href'
import { useFolderNavigation } from '@widgets/storage/workspace-data/use-folder-navigation'
import { useLoginRedirect } from '@widgets/storage/workspace-data/use-login-redirect'

type AssetPage = { data: DriveAsset[]; pagination: { page: number; totalPages: number } }

const FIRST_PAGE = 1
const NO_FOLDERS: readonly DriveFolderContent[] = []
const NO_FILES: readonly DriveAsset[] = []

const getLastPage = ({ pagination }: AssetPage) => Math.max(FIRST_PAGE, pagination.totalPages)

const readFolderOfKey = (queryKey: QueryKey | undefined) => {
    const query = queryKey?.at(-1)
    return typeof query === 'object' && query !== null && 'folderId' in query ? query.folderId : undefined
}

/** Reads what the open folder shows: its folders on the first page, and one page of its files. */
export const useFolderContent = (userId: string) => {
    const t = useTranslations()
    const locale = useLocale()
    const { folderId, openFolder } = useFolderNavigation()
    const { page: requestedPage } = useStorageStore(selectFolderView(folderId))
    const sortField = useStorageStore((state) => state.sortField)
    const sortOrder = useStorageStore((state) => state.sortOrder)
    const kind = useStorageStore((state) => state.kindFilter)

    const createPageOptions = (page: number) => {
        const query = createContentQuery({ folderId, page, sortField, sortOrder, kind })

        return {
            ...assetListQueryOptions(userId, query),
            placeholderData: <Page extends AssetPage>(previousPage: Page | undefined, previousQuery: { queryKey: QueryKey } | undefined) => {
                if (previousPage === undefined || previousPage.pagination.page > getLastPage(previousPage)) return undefined
                return readFolderOfKey(previousQuery?.queryKey) === query.folderId ? previousPage : undefined
            },
        }
    }

    const treeQuery = useFolderTree(userId)
    const requestedQuery = useQuery(createPageOptions(requestedPage))
    const isPageKnown = requestedQuery.data !== undefined && !requestedQuery.isPlaceholderData
    const page = isPageKnown ? Math.min(requestedPage, getLastPage(requestedQuery.data)) : requestedPage
    const filesQuery = useQuery(createPageOptions(page))

    const folders = treeQuery.data ?? NO_FOLDERS
    const childFolders = page === FIRST_PAGE ? sortFolders(listChildFolders(folders, folderId), sortField, sortOrder, locale) : NO_FOLDERS
    const files = filesQuery.data?.data ?? NO_FILES
    const items: readonly DriveItem[] = [
        ...childFolders.map((data) => ({ kind: 'folder' as const, data })),
        ...files.map((data) => ({ kind: 'asset' as const, data })),
    ]

    const isFolderMissing = folderId !== null && treeQuery.isSuccess && !treeQuery.isFetching && !folders.some(({ id }) => id === folderId)

    const leaveMissingFolder = useEffectEvent(() => {
        if (parseFolderParam(new URLSearchParams(window.location.search).get(FOLDER_PARAM)) !== folderId) return
        openFolder(null, { isReplaced: true })
        toast.error(t('errorFolderNotFound'))
    })

    useEffect(() => {
        if (isFolderMissing) leaveMissingFolder()
    }, [isFolderMissing, folderId])

    useLoginRedirect([treeQuery.error, requestedQuery.error, filesQuery.error])

    return {
        folderId,
        folders,
        childFolders,
        files,
        items,
        page,
        totalPages: filesQuery.data === undefined ? FIRST_PAGE : getLastPage(filesQuery.data),
        total: filesQuery.data?.pagination.total ?? 0,
        isFoldersLoading: treeQuery.isPending,
        isFilesLoading: filesQuery.isPending,
        isRefreshing: filesQuery.isPlaceholderData,
        hasFoldersFailed: treeQuery.isLoadingError,
        hasFilesFailed: filesQuery.isLoadingError,
        retryFolders: () => void treeQuery.refetch(),
        retryFiles: () => void filesQuery.refetch(),
    }
}
