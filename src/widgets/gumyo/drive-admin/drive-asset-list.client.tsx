'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { File, Trash2 } from 'lucide-react'
import { type FC, useRef, useState } from 'react'
import type { z } from 'zod'
import { Button } from '@sharpening/core/components/button'
import { adminDriveAssetListQueryOptions, useDeleteAdminDriveAsset } from '@entities/gumyo/drive-admin/drive-admin.query'
import type { AdminDriveAsset, StorageTierCode } from '@entities/gumyo/drive-admin/drive-admin.schema'
import { STORAGE_TIER_LABEL, UPLOAD_STATUS_LABEL } from '@features/gumyo/drive-label/drive-label.constant'
import { DriveVisibilityBadge } from '@features/gumyo/drive-label/drive-visibility-badge'
import { DRIVE_VISIBILITY_LABEL } from '@features/gumyo/drive-label/drive-visibility.constant'
import { StorageTierText } from '@features/gumyo/drive-label/storage-tier-text'
import { UploadStatusBadge } from '@features/gumyo/drive-label/upload-status-badge'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { formatFileSize } from '@shared/lib/format-file-size'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import {
    DRIVE_ASSET_LIST_PATH,
    DRIVE_SEARCH_MAX_LENGTH,
    type driveAssetListSchema,
    UPLOAD_STATUSES,
} from '@widgets/gumyo/drive-admin/drive-admin-query'
import { DriveAssetQuickView } from '@widgets/gumyo/drive-admin/drive-asset-quick-view.client'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { UserFilter } from '@widgets/gumyo/user-filter/user-filter.client'

type DriveAssetListProps = {
    query: z.output<typeof driveAssetListSchema>
    /** Whether the viewer has `drive:delete`. */
    canDelete: boolean
    /** Whether the viewer has `user:list`. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const ROOT_FOLDER_ID = 'root'
const ROOT_FOLDER_NAME = '홈'
const DEFAULT_SORT = { key: 'createdAt', order: 'desc' } as const
const TIER_LABEL = { L1: STORAGE_TIER_LABEL.fast, L3: STORAGE_TIER_LABEL['google-drive'] } as const satisfies Record<StorageTierCode, string>
const TIER_OPTIONS = Object.entries(TIER_LABEL).map(([value, label]) => ({ value, label }))
const STATUS_OPTIONS = UPLOAD_STATUSES.map((status) => ({ value: status, label: UPLOAD_STATUS_LABEL[status] }))
const NUMBER_CLASS_NAME = 'font-mono text-2xs whitespace-nowrap tabular-nums'

const getConditions = ({ tier, status, folderId }: DriveAssetListProps['query'], firstFolderName?: string | null): readonly ListCondition[] => [
    ...(tier ? [{ name: '저장 위치', value: TIER_LABEL[tier], params: ['tier'] }] : []),
    ...(status ? [{ name: '상태', value: UPLOAD_STATUS_LABEL[status], params: ['status'] }] : []),
    ...(folderId
        ? [{ name: '폴더', value: folderId === ROOT_FOLDER_ID ? ROOT_FOLDER_NAME : (firstFolderName ?? '고른 폴더'), params: ['folderId'] }]
        : []),
]

const createDeleteDescription = ({ userEmail, sizeBytes, isPublic }: AdminDriveAsset) =>
    `소유자 ${userEmail}, 크기 ${formatFileSize(sizeBytes)}, ${isPublic ? DRIVE_VISIBILITY_LABEL.PUBLIC : DRIVE_VISIBILITY_LABEL.PRIVATE} 파일입니다. 사용자의 저장소에서도 사라지고 되돌릴 수 없습니다.`

export const DriveAssetList: FC<DriveAssetListProps> = ({ query, canDelete, canListUsers, canOpenUsers }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [quickViewAsset, setQuickViewAsset] = useState<AdminDriveAsset | null>(null)
    const [isQuickViewOpen, setIsQuickViewOpen] = useState(false)
    const [deleteTarget, setDeleteTarget] = useState<AdminDriveAsset | null>(null)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)

    const { data, isError, isPlaceholderData, refetch } = useQuery({
        ...adminDriveAssetListQueryOptions(query),
        placeholderData: keepPreviousData,
    })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(DRIVE_ASSET_LIST_PATH, query, { page }),
    })
    const firstAsset = isPlaceholderData ? undefined : data?.data[0]
    const userCondition = useUserCondition({ userId: query.userId, canOpenUsers, firstEmail: firstAsset?.userEmail })
    const { mutateAsync: remove } = useDeleteAdminDriveAsset()

    const address = { pathname: DRIVE_ASSET_LIST_PATH, query }

    const handleQuickView = (asset: AdminDriveAsset) => {
        setQuickViewAsset(asset)
        setIsQuickViewOpen(true)
    }

    const handleAskDelete = (asset: AdminDriveAsset) => {
        setDeleteTarget(asset)
        setIsDeleteOpen(true)
    }

    const handleDelete = async () => {
        if (deleteTarget === null) return true

        try {
            await remove(deleteTarget.id)
            return true
        } catch (error) {
            return isMissing(error)
        }
    }

    const handleDeleteCloseFocus = (event: Event) => {
        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-drive-asset-delete='${deleteTarget?.id}']`)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(button ?? table)?.focus()
    }

    const deleteColumn: ResourceTableColumn<AdminDriveAsset> = {
        key: 'delete',
        label: '삭제',
        isPriority: true,
        className: 'w-10 px-0! text-center',
        render: (asset) => (
            <Button
                variant='ghost'
                size='bar-icon'
                aria-label={`${asset.originalName} 삭제`}
                data-drive-asset-delete={asset.id}
                onClick={() => handleAskDelete(asset)}
                className='w-10 text-muted-foreground hover:text-destructive'>
                <Trash2 aria-hidden='true' />
            </Button>
        ),
    }
    const columns: readonly ResourceTableColumn<AdminDriveAsset>[] = [
        {
            key: 'name',
            label: '이름',
            sortKey: 'name',
            firstOrder: 'asc',
            isPriority: true,
            render: ({ originalName }) => (
                <span title={originalName} className='block max-w-36 truncate leading-normal font-medium md:max-w-48'>
                    {originalName}
                </span>
            ),
        },
        {
            key: 'owner',
            label: '소유자',
            render: ({ userId, userEmail }) => (
                <div className='max-w-44'>
                    <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />
                </div>
            ),
        },
        {
            key: 'folder',
            label: '폴더',
            render: ({ folderName }) => (
                <span title={folderName ?? undefined} className='block max-w-32 truncate leading-normal'>
                    {folderName ?? ROOT_FOLDER_NAME}
                </span>
            ),
        },
        {
            key: 'type',
            label: '형식',
            className: 'text-2xs text-muted-foreground max-2xl:hidden',
            render: ({ mimeType }) => (
                <span title={mimeType} className='block max-w-24 truncate leading-normal'>
                    {mimeType}
                </span>
            ),
        },
        {
            key: 'size',
            label: '크기',
            sortKey: 'size',
            firstOrder: 'desc',
            align: 'end',
            className: NUMBER_CLASS_NAME,
            render: ({ sizeBytes }) => formatFileSize(sizeBytes),
        },
        { key: 'tier', label: '저장 위치', render: ({ storageTiers }) => <StorageTierText storageTiers={storageTiers} /> },
        { key: 'status', label: '상태', isPriority: true, render: ({ uploadStatus }) => <UploadStatusBadge status={uploadStatus} /> },
        { key: 'visibility', label: '공개', render: ({ isPublic }) => <DriveVisibilityBadge isPublic={isPublic} /> },
        {
            key: 'access',
            label: '조회 수',
            sortKey: 'accessCount',
            firstOrder: 'desc',
            align: 'end',
            className: NUMBER_CLASS_NAME,
            render: ({ accessCount }) => formatCount(accessCount),
        },
        {
            key: 'lastViewed',
            label: '마지막 조회',
            sortKey: 'lastViewedAt',
            firstOrder: 'desc',
            render: ({ lastViewedAt }) =>
                lastViewedAt ? <Timestamp value={lastViewedAt} format='date' /> : <span className='text-2xs text-muted-foreground'>조회 없음</span>,
        },
        {
            key: 'createdAt',
            label: '만든 날',
            sortKey: 'createdAt',
            firstOrder: 'desc',
            render: ({ createdAt }) => <Timestamp value={createdAt} format='date' />,
        },
        ...(canDelete ? [deleteColumn] : []),
    ]

    return (
        <>
            <ConsolePage
                title='파일'
                scrollKey={createListSearch({ ...query, sort: undefined, order: undefined })}
                toolbar={
                    <ListToolbar
                        {...address}
                        label='파일'
                        search={{ label: '파일 이름', placeholder: '파일 이름', maxLength: DRIVE_SEARCH_MAX_LENGTH }}
                        conditions={[...getConditions(query, firstAsset?.folderName), ...(userCondition ? [userCondition] : [])]}>
                        <ListSelect {...address} label='저장 위치' param='tier' allLabel='전체 위치' options={TIER_OPTIONS} />
                        <ListSelect {...address} label='상태' param='status' allLabel='전체 상태' options={STATUS_OPTIONS} />
                        <UserFilter {...address} condition={userCondition} canListUsers={canListUsers} />
                    </ListToolbar>
                }
                bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
                <div ref={contentRef} className='flex grow flex-col'>
                    <ResourceTable
                        {...address}
                        label='파일 목록'
                        columns={columns}
                        rows={isPastEnd ? undefined : data?.data}
                        getRowId={({ id }) => id.toString()}
                        getRowName={({ originalName }) => originalName}
                        defaultSort={DEFAULT_SORT}
                        empty={{ title: '파일이 없습니다', icon: <File /> }}
                        hasFailed={isError}
                        isRefreshing={isPlaceholderData}
                        onRetry={() => refetch()}
                        onQuickView={handleQuickView}
                    />
                </div>
            </ConsolePage>
            {quickViewAsset ? (
                <DriveAssetQuickView asset={quickViewAsset} isOpen={isQuickViewOpen} canOpenUsers={canOpenUsers} onOpenChange={setIsQuickViewOpen} />
            ) : null}
            <ConfirmDialog
                open={isDeleteOpen}
                onOpenChange={setIsDeleteOpen}
                title={`'${deleteTarget?.originalName ?? ''}' 파일을 삭제할까요?`}
                description={deleteTarget ? createDeleteDescription(deleteTarget) : ''}
                cancelLabel='취소'
                confirmLabel='삭제'
                onConfirm={handleDelete}
                onCloseAutoFocus={handleDeleteCloseFocus}
            />
        </>
    )
}
