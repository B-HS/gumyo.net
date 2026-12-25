'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Folder } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import type { z } from 'zod'
import { adminDriveFolderListQueryOptions } from '@entities/gumyo/drive-admin/drive-admin.query'
import type { AdminDriveFolder } from '@entities/gumyo/drive-admin/drive-admin.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { formatFileSize } from '@shared/lib/format-file-size'
import { formatCount } from '@shared/ui/format-count'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import {
    DRIVE_ASSET_LIST_PATH,
    DRIVE_FOLDER_LIST_PATH,
    DRIVE_SEARCH_MAX_LENGTH,
    type driveFolderListSchema,
} from '@widgets/gumyo/drive-admin/drive-admin-query'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { UserFilter } from '@widgets/gumyo/user-filter/user-filter.client'

type DriveFolderListProps = {
    query: z.output<typeof driveFolderListSchema>
    /** Whether the viewer has `user:list`. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const PATH_SEPARATOR = ' / '
const NUMBER_CLASS_NAME = 'font-mono text-2xs whitespace-nowrap tabular-nums'

const getPathText = ({ name, path }: AdminDriveFolder) => (path.length === 0 ? name : path.map((folder) => folder.name).join(PATH_SEPARATOR))

export const DriveFolderList: FC<DriveFolderListProps> = ({ query, canListUsers, canOpenUsers }) => {
    const { data, isError, isPlaceholderData, refetch } = useQuery({
        ...adminDriveFolderListQueryOptions(query),
        placeholderData: keepPreviousData,
    })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(DRIVE_FOLDER_LIST_PATH, query, { page }),
    })
    const userCondition = useUserCondition({
        userId: query.userId,
        canOpenUsers,
        firstEmail: isPlaceholderData ? undefined : data?.data[0]?.userEmail,
    })

    const address = { pathname: DRIVE_FOLDER_LIST_PATH, query }

    const columns: readonly ResourceTableColumn<AdminDriveFolder>[] = [
        {
            key: 'user',
            label: '사용자',
            render: ({ userId, userEmail }) => <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />,
        },
        {
            key: 'path',
            label: '경로',
            isPriority: true,
            render: (folder) => {
                const pathText = getPathText(folder)
                return (
                    <Link
                        href={createListHref(DRIVE_ASSET_LIST_PATH, { folderId: folder.id }, {})}
                        title={pathText}
                        prefetch={false}
                        className='flex max-w-56 leading-normal font-medium whitespace-pre underline-offset-4 hover:underline md:max-w-lg'>
                        <span className='min-w-0 overflow-hidden text-ellipsis whitespace-pre'>
                            {pathText.slice(0, pathText.length - folder.name.length)}
                        </span>
                        <span className='max-w-full shrink-0 truncate'>{folder.name}</span>
                    </Link>
                )
            },
        },
        {
            key: 'assets',
            label: '파일 수',
            align: 'end',
            isPriority: true,
            className: NUMBER_CLASS_NAME,
            render: ({ assetCount }) => formatCount(assetCount),
        },
        {
            key: 'size',
            label: '크기',
            align: 'end',
            className: NUMBER_CLASS_NAME,
            render: ({ totalBytes }) => formatFileSize(totalBytes),
        },
        { key: 'createdAt', label: '만든 날', render: ({ createdAt }) => <Timestamp value={createdAt} format='date' /> },
    ]

    return (
        <ConsolePage
            title='폴더'
            scrollKey={createListSearch(query)}
            toolbar={
                <ListToolbar
                    {...address}
                    label='폴더'
                    search={{ label: '폴더 이름', placeholder: '폴더 이름', maxLength: DRIVE_SEARCH_MAX_LENGTH }}
                    conditions={userCondition ? [userCondition] : []}>
                    <UserFilter {...address} condition={userCondition} canListUsers={canListUsers} />
                </ListToolbar>
            }
            bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
            <ResourceTable
                {...address}
                label='폴더 목록'
                columns={columns}
                rows={isPastEnd ? undefined : data?.data}
                getRowId={({ id }) => id}
                getRowName={getPathText}
                empty={{ title: '폴더가 없습니다', icon: <Folder /> }}
                hasFailed={isError}
                isRefreshing={isPlaceholderData}
                onRetry={() => refetch()}
            />
        </ConsolePage>
    )
}
