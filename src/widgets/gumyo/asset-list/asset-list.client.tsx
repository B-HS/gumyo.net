'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { File, Upload } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { DRIVE_ROOT_FOLDER_ID } from '@entities/drive/drive.constant'
import { getFolderPath } from '@entities/drive/drive.folder'
import { assetListQueryOptions, folderTreeQueryOptions, quotaQueryOptions } from '@entities/drive/drive.query'
import type { DriveAsset } from '@entities/drive/drive.type'
import { DRIVE_KIND_LABEL } from '@features/gumyo/drive-label/drive-label.constant'
import { DriveVisibilityBadge } from '@features/gumyo/drive-label/drive-visibility-badge'
import { DRIVE_VISIBILITY_LABEL } from '@features/gumyo/drive-label/drive-visibility.constant'
import { UploadStatusBadge } from '@features/gumyo/drive-label/upload-status-badge'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { useRowSelection } from '@features/gumyo/resource-table/use-row-selection'
import { OptionCombobox } from '@features/option-combobox/option-combobox'
import { QuotaBar } from '@features/quota-bar/quota-bar'
import { ROOT_FOLDER_NAME } from '@shared/gumyo/constants/label'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createDetailHref, createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { useSearchNavigation } from '@shared/hooks/use-search-navigation'
import { formatFileSize } from '@shared/lib/format-file-size'
import { BarButton } from '@shared/ui/bar-button'
import { Timestamp } from '@shared/ui/timestamp'
import { AssetBulkActions } from '@widgets/gumyo/asset-list/asset-bulk-actions.client'
import {
    ASSET_KINDS,
    ASSET_LIST_PATH,
    ASSET_SEARCH_MAX_LENGTH,
    type AssetListAddress,
    toAssetListQuery,
} from '@widgets/gumyo/asset-list/asset-list-query'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'

export type AssetListProps = {
    userId: string
    query: AssetListAddress
    /** Origin of the storage site, which is where files are uploaded. */
    storageOrigin: string
}

const ALL_FOLDERS = { value: '__all__', label: '전체 폴더' } as const
const ROOT_FOLDER = { value: DRIVE_ROOT_FOLDER_ID, label: ROOT_FOLDER_NAME } as const
const FOLDER_FILTER_LABELS = { search: '폴더 찾기', searchPlaceholder: '폴더 이름', list: '폴더', empty: '폴더가 없습니다.' } as const
const PATH_SEPARATOR = ' / '
const DEFAULT_SORT = { key: 'created', order: 'desc' } as const
const KIND_OPTIONS = ASSET_KINDS.map((kind) => ({ value: kind, label: DRIVE_KIND_LABEL[kind] }))
const VISIBILITY_OPTIONS = [
    { value: 'true', label: DRIVE_VISIBILITY_LABEL.PUBLIC },
    { value: 'false', label: DRIVE_VISIBILITY_LABEL.PRIVATE },
]

const getConditions = ({ kind, folderId, isPublic }: AssetListAddress, folderLabel: string | undefined): readonly ListCondition[] => [
    ...(kind ? [{ name: '종류', value: DRIVE_KIND_LABEL[kind], params: ['kind'] }] : []),
    ...(folderId ? [{ name: '폴더', value: folderLabel ?? '고른 폴더', params: ['folderId'] }] : []),
    ...(isPublic === undefined
        ? []
        : [{ name: '공개', value: isPublic ? DRIVE_VISIBILITY_LABEL.PUBLIC : DRIVE_VISIBILITY_LABEL.PRIVATE, params: ['isPublic'] }]),
]

export const AssetList: FC<AssetListProps> = ({ userId, query, storageOrigin }) => {
    const { data, isError, isPlaceholderData, refetch } = useQuery({
        ...assetListQueryOptions(userId, toAssetListQuery(query)),
        placeholderData: keepPreviousData,
    })
    const { data: folders = [] } = useQuery(folderTreeQueryOptions(userId))
    const { data: quota, isError: hasQuotaFailed } = useQuery(quotaQueryOptions(userId))
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(ASSET_LIST_PATH, query, { page }),
    })
    const rows = isPastEnd ? undefined : data?.data
    const selection = useRowSelection(rows?.map(({ id }) => id.toString()) ?? [])
    const { isPending: isNavigating, navigate } = useSearchNavigation()

    const address = { pathname: ASSET_LIST_PATH, query }
    const listSearch = createListSearch(query)
    const folderOptions = [
        ALL_FOLDERS,
        ROOT_FOLDER,
        ...folders
            .map(({ id }) => ({
                value: id,
                label: getFolderPath(folders, id)
                    .map(({ name }) => name)
                    .join(PATH_SEPARATOR),
            }))
            .toSorted((a, b) => a.label.localeCompare(b.label, 'ko')),
    ]
    const findFolderLabel = (folderId: string) => folderOptions.find(({ value }) => value === folderId)?.label
    const folderLabel = query.folderId === undefined ? undefined : findFolderLabel(query.folderId)

    const handleFolderChange = (value: string) =>
        navigate(createListHref(ASSET_LIST_PATH, query, { folderId: value === ALL_FOLDERS.value ? undefined : value }))

    const columns: readonly ResourceTableColumn<DriveAsset>[] = [
        {
            key: 'name',
            label: '이름',
            sortKey: 'name',
            firstOrder: 'asc',
            isPriority: true,
            render: ({ id, originalName }) => (
                <Link
                    href={createDetailHref(`${ASSET_LIST_PATH}/${id}`, listSearch)}
                    title={originalName}
                    prefetch={false}
                    className='block max-w-40 truncate leading-normal font-medium underline-offset-4 hover:underline md:max-w-80'>
                    {originalName}
                </Link>
            ),
        },
        { key: 'kind', label: '종류', render: ({ kind }) => DRIVE_KIND_LABEL[kind] },
        {
            key: 'size',
            label: '크기',
            sortKey: 'size',
            firstOrder: 'desc',
            align: 'end',
            className: 'font-mono text-2xs whitespace-nowrap tabular-nums',
            render: ({ sizeBytes }) => formatFileSize(sizeBytes),
        },
        {
            key: 'folder',
            label: '폴더',
            render: ({ folderId }) => {
                const label = findFolderLabel(folderId ?? DRIVE_ROOT_FOLDER_ID)

                return label === undefined ? null : (
                    <span title={label} className='block max-w-48 truncate leading-normal'>
                        {label}
                    </span>
                )
            },
        },
        { key: 'visibility', label: '공개', isPriority: true, render: ({ isPublic }) => <DriveVisibilityBadge isPublic={isPublic} /> },
        { key: 'status', label: '상태', render: ({ uploadStatus }) => <UploadStatusBadge status={uploadStatus} /> },
        {
            key: 'createdAt',
            label: '만든 날',
            sortKey: 'created',
            firstOrder: 'desc',
            render: ({ createdAt }) => <Timestamp value={createdAt} format='date' />,
        },
        {
            key: 'updatedAt',
            label: '고친 날',
            sortKey: 'updated',
            firstOrder: 'desc',
            render: ({ updatedAt }) => <Timestamp value={updatedAt} format='date' />,
        },
    ]

    return (
        <ConsolePage
            title='파일'
            scrollKey={createListSearch({ ...query, sort: undefined, order: undefined })}
            end={
                <>
                    <AssetBulkActions
                        userId={userId}
                        rootFolderName={ROOT_FOLDER_NAME}
                        assets={rows?.filter(({ id }) => selection.selectedIds.includes(id.toString())) ?? []}
                        onDone={selection.select}
                    />
                    <BarButton
                        label='보관함에서 올리기'
                        icon={<Upload />}
                        tone='primary'
                        isCollapsible
                        href={storageOrigin}
                        linkComponent='a'
                        target='_blank'
                        rel='noopener noreferrer'
                    />
                </>
            }
            toolbar={
                <ListToolbar
                    {...address}
                    label='파일'
                    search={{ label: '파일 이름', placeholder: '파일 이름', maxLength: ASSET_SEARCH_MAX_LENGTH }}
                    conditions={getConditions(query, folderLabel)}>
                    <ListSelect {...address} label='종류' param='kind' allLabel='전체 종류' options={KIND_OPTIONS} />
                    <OptionCombobox
                        variant='bar'
                        label='폴더'
                        options={folderOptions}
                        value={query.folderId ?? ALL_FOLDERS.value}
                        placeholder='고른 폴더'
                        labels={FOLDER_FILTER_LABELS}
                        isDisabled={isNavigating}
                        onChange={handleFolderChange}
                        className='max-w-56'
                    />
                    <ListToggleGroup {...address} label='공개 여부' param='isPublic' allLabel='전체' options={VISIBILITY_OPTIONS} />
                </ListToolbar>
            }
            bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
            {quota ? (
                <QuotaBar
                    used={quota.used}
                    total={quota.total}
                    label='저장 공간 사용량'
                    className='h-sub-bar border-b border-border bg-card px-3.5'
                />
            ) : (
                <p className='flex h-sub-bar shrink-0 items-center border-b border-border bg-card px-3.5 text-2xs text-muted-foreground'>
                    {hasQuotaFailed ? '사용량을 불러오지 못했습니다.' : '사용량을 불러오는 중'}
                </p>
            )}
            <ResourceTable
                {...address}
                label='파일 목록'
                columns={columns}
                rows={rows}
                getRowId={({ id }) => id.toString()}
                getRowName={({ originalName }) => originalName}
                defaultSort={DEFAULT_SORT}
                empty={{ title: '파일이 없습니다', description: '보관함에서 파일을 올리면 여기에 나옵니다.', icon: <File /> }}
                hasFailed={isError}
                isRefreshing={isPlaceholderData}
                onRetry={() => refetch()}
                selection={selection}
            />
        </ConsolePage>
    )
}
