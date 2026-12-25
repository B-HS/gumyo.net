'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Users } from 'lucide-react'
import type { FC } from 'react'
import { messageFollowListQueryOptions } from '@entities/gumyo/message-follow/message-follow.query'
import type { MessageFollow, MessageFollowListQuery } from '@entities/gumyo/message-follow/message-follow.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { UserFilter } from '@widgets/gumyo/user-filter/user-filter.client'

type FollowListProps = {
    query: MessageFollowListQuery
    /** Whether the viewer has `user:list`. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const PATHNAME = '/admin/messages/follows'
const SHORT_ID_LENGTH = 8
const OLD_DATA_NOTE = '새 팔로우를 만드는 기능이 없어 예전 자료만 있습니다.'

export const FollowList: FC<FollowListProps> = ({ query, canListUsers, canOpenUsers }) => {
    const { data, isError, isPlaceholderData, refetch } = useQuery({
        ...messageFollowListQueryOptions(query),
        placeholderData: keepPreviousData,
    })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(PATHNAME, query, { page }),
    })
    const userCondition = useUserCondition({ userId: query.userId, canOpenUsers })

    const address = { pathname: PATHNAME, query }
    const hasToolbar = canListUsers || userCondition !== null

    const renderUser = (userId: string, email: string | null) =>
        email === null ? (
            <span title={userId} className='font-mono text-2xs'>
                {userId.slice(0, SHORT_ID_LENGTH)}
            </span>
        ) : (
            <UserCell userId={userId} email={email} canOpenUsers={canOpenUsers} />
        )

    const columns: readonly ResourceTableColumn<MessageFollow>[] = [
        { key: 'follower', label: '팔로우한 사람', render: ({ followerId, followerEmail }) => renderUser(followerId, followerEmail) },
        { key: 'following', label: '받은 사람', render: ({ followingId, followingEmail }) => renderUser(followingId, followingEmail) },
        { key: 'createdAt', label: '시각', render: ({ createdAt }) => <Timestamp value={createdAt} /> },
    ]

    return (
        <ConsolePage
            title='팔로우'
            scrollKey={createListSearch(query)}
            toolbar={
                hasToolbar ? (
                    <ListToolbar {...address} label='팔로우' conditions={userCondition ? [userCondition] : []}>
                        <UserFilter {...address} condition={userCondition} canListUsers={canListUsers} />
                    </ListToolbar>
                ) : undefined
            }
            bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
            <p className='shrink-0 border-b border-border px-3.5 py-2 text-2xs leading-normal text-muted-foreground'>{OLD_DATA_NOTE}</p>
            <ResourceTable
                {...address}
                label='팔로우 목록'
                columns={columns}
                rows={isPastEnd ? undefined : data?.data}
                getRowId={({ followerId, followingId }) => `${followerId}:${followingId}`}
                getRowName={({ followerId, followerEmail }) => followerEmail ?? followerId}
                empty={{ title: '팔로우가 없습니다', icon: <Users /> }}
                hasFailed={isError}
                isRefreshing={isPlaceholderData}
                onRetry={() => refetch()}
            />
        </ConsolePage>
    )
}
