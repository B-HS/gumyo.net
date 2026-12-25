'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Users } from 'lucide-react'
import Link from 'next/link'
import { type FC, useState } from 'react'
import { userListQueryOptions } from '@entities/gumyo/user/user.query'
import { type User, USER_ROLES, type UserListQuery } from '@entities/gumyo/user/user.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UserRoleBadges } from '@features/gumyo/user-role/user-role-badges'
import { USER_ROLE_LABEL } from '@features/gumyo/user-role/user-role.constant'
import { UserStatus } from '@features/gumyo/user-status/user-status'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createDetailHref, createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { formatFileSize } from '@shared/lib/format-file-size'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { UserQuickView } from '@widgets/gumyo/user-list/user-quick-view.client'

type UserListProps = {
    query: UserListQuery & { page: number }
    /** Whether the viewer may open the detail screen of a user. */
    canOpenUsers: boolean
}

const PATHNAME = '/admin/users'
const DEFAULT_SORT = { key: 'createdAt', order: 'desc' } as const
const ROLE_OPTIONS = USER_ROLES.map((role) => ({ value: role, label: USER_ROLE_LABEL[role] }))
const BANNED_LABEL = '차단됨'
const NOT_BANNED_LABEL = '정상'
const BANNED_OPTIONS = [
    { value: 'true', label: BANNED_LABEL },
    { value: 'false', label: NOT_BANNED_LABEL },
]
const EMAIL_CLASS_NAME = 'block max-w-32 truncate leading-normal md:max-w-64'

const getConditions = ({ role, banned }: UserListQuery): readonly ListCondition[] => [
    ...(role ? [{ name: '역할', value: USER_ROLE_LABEL[role], params: ['role'] }] : []),
    ...(banned === undefined ? [] : [{ name: '차단', value: banned ? BANNED_LABEL : NOT_BANNED_LABEL, params: ['banned'] }]),
]

export const UserList: FC<UserListProps> = ({ query, canOpenUsers }) => {
    const [quickViewUser, setQuickViewUser] = useState<User | null>(null)
    const [isQuickViewOpen, setIsQuickViewOpen] = useState(false)

    const { data, dataUpdatedAt, isError, isPlaceholderData, refetch } = useQuery({
        ...userListQueryOptions(query),
        placeholderData: keepPreviousData,
    })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(PATHNAME, query, { page }),
    })

    const address = { pathname: PATHNAME, query }
    const listSearch = createListSearch(query)

    const getDetailHref = ({ id }: User) => createDetailHref(`${PATHNAME}/${encodeURIComponent(id)}`, listSearch)

    const handleQuickView = (user: User) => {
        setQuickViewUser(user)
        setIsQuickViewOpen(true)
    }

    const columns: readonly ResourceTableColumn<User>[] = [
        {
            key: 'email',
            label: '이메일',
            sortKey: 'email',
            firstOrder: 'asc',
            isPriority: true,
            render: (user) =>
                canOpenUsers ? (
                    <Link
                        href={getDetailHref(user)}
                        title={user.email}
                        prefetch={false}
                        className={`${EMAIL_CLASS_NAME} font-medium underline-offset-4 hover:underline`}>
                        {user.email}
                    </Link>
                ) : (
                    <span title={user.email} className={EMAIL_CLASS_NAME}>
                        {user.email}
                    </span>
                ),
        },
        {
            key: 'name',
            label: '이름',
            sortKey: 'name',
            firstOrder: 'asc',
            render: ({ name }) => (
                <span title={name} className='block max-w-40 truncate leading-normal'>
                    {name}
                </span>
            ),
        },
        { key: 'role', label: '역할', isPriority: true, render: ({ roles }) => <UserRoleBadges role={roles.join()} /> },
        {
            key: 'status',
            label: '상태',
            isPriority: true,
            render: (user) => <UserStatus user={user} now={dataUpdatedAt} expiryClassName='max-md:hidden' />,
        },
        { key: 'timezone', label: '시간대', className: 'text-2xs text-muted-foreground', render: ({ timezone }) => timezone },
        {
            key: 'storage',
            label: '용량',
            sortKey: 'storageUsed',
            firstOrder: 'desc',
            align: 'end',
            className: 'font-mono text-2xs whitespace-nowrap tabular-nums',
            render: ({ storageUsedBytes, storageQuotaBytes }) => `${formatFileSize(storageUsedBytes)} / ${formatFileSize(storageQuotaBytes)}`,
        },
        {
            key: 'lastSession',
            label: '최근 접속',
            render: ({ lastSessionAt }) =>
                lastSessionAt ? <Timestamp value={lastSessionAt} /> : <span className='text-2xs text-muted-foreground'>접속 없음</span>,
        },
        {
            key: 'createdAt',
            label: '가입일',
            sortKey: 'createdAt',
            firstOrder: 'desc',
            render: ({ createdAt }) => <Timestamp value={createdAt} format='date' />,
        },
    ]

    return (
        <>
            <ConsolePage
                title='사용자'
                scrollKey={createListSearch({ ...query, sort: undefined, order: undefined })}
                toolbar={
                    <ListToolbar
                        {...address}
                        label='사용자'
                        search={{ label: '이메일이나 이름', placeholder: '이메일, 이름' }}
                        conditions={getConditions(query)}>
                        <ListSelect {...address} label='역할' param='role' allLabel='전체 역할' options={ROLE_OPTIONS} />
                        <ListToggleGroup {...address} label='차단' param='banned' allLabel='전체' options={BANNED_OPTIONS} />
                    </ListToolbar>
                }
                bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
                <ResourceTable
                    {...address}
                    label='사용자 목록'
                    columns={columns}
                    rows={isPastEnd ? undefined : data?.data}
                    getRowId={({ id }) => id}
                    getRowName={({ email }) => email}
                    defaultSort={DEFAULT_SORT}
                    empty={{ title: '사용자가 없습니다', icon: <Users /> }}
                    hasFailed={isError}
                    isRefreshing={isPlaceholderData}
                    onRetry={() => refetch()}
                    onQuickView={handleQuickView}
                />
            </ConsolePage>
            {quickViewUser ? (
                <UserQuickView
                    user={quickViewUser}
                    now={dataUpdatedAt}
                    isOpen={isQuickViewOpen}
                    href={canOpenUsers ? getDetailHref(quickViewUser) : undefined}
                    onOpenChange={setIsQuickViewOpen}
                />
            ) : null}
        </>
    )
}
