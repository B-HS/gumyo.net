'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Music } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { spotifyAccountListQueryOptions } from '@entities/gumyo/spotify/spotify.query'
import type { OwnedSpotifyAccount, SpotifyAccountListQuery } from '@entities/gumyo/spotify/spotify.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { CountText } from '@shared/ui/count-text'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { getSpotifyConditions } from '@widgets/gumyo/spotify-admin/get-spotify-conditions'
import { SPOTIFY_ACTIVE_LABEL, SPOTIFY_ACTIVE_OPTIONS, SPOTIFY_ADMIN_PATH } from '@widgets/gumyo/spotify-admin/spotify-admin.constant'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'

type SpotifyAccountListProps = {
    query: SpotifyAccountListQuery
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const { ACCOUNTS, KEYS, WIDGETS } = SPOTIFY_ADMIN_PATH

const getAccountName = ({ displayName, spotifyUserId }: OwnedSpotifyAccount) => displayName ?? spotifyUserId

const createCountColumn = (
    column: { key: string; label: string },
    pathname: string,
    getCount: (account: OwnedSpotifyAccount) => number,
): ResourceTableColumn<OwnedSpotifyAccount> => ({
    ...column,
    align: 'end',
    render: (account) => (
        <Link
            href={createListHref(pathname, {}, { accountId: account.id })}
            aria-label={`${getAccountName(account)} ${column.label} ${getCount(account)}개`}
            prefetch={false}
            className='underline-offset-4 hover:underline'>
            <CountText value={getCount(account)} />
        </Link>
    ),
})

export const SpotifyAccountList: FC<SpotifyAccountListProps> = ({ query, canOpenUsers }) => {
    const { data, isError, isPlaceholderData, refetch } = useQuery({ ...spotifyAccountListQueryOptions(query), placeholderData: keepPreviousData })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(ACCOUNTS, query, { page }),
    })
    const firstRow = isPlaceholderData ? undefined : data?.data[0]
    const userCondition = useUserCondition({ userId: query.userId, canOpenUsers, firstEmail: firstRow?.userEmail })

    const address = { pathname: ACCOUNTS, query }

    const columns: readonly ResourceTableColumn<OwnedSpotifyAccount>[] = [
        {
            key: 'user',
            label: '사용자',
            isPriority: true,
            render: ({ userId, userEmail }) => <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />,
        },
        {
            key: 'name',
            label: '표시 이름',
            render: (account) => (
                <span title={getAccountName(account)} className='block max-w-40 truncate leading-normal'>
                    {getAccountName(account)}
                </span>
            ),
        },
        {
            key: 'email',
            label: 'Spotify 이메일',
            render: ({ email }) =>
                email === null ? null : (
                    <span title={email} className='block max-w-40 truncate leading-normal'>
                        {email}
                    </span>
                ),
        },
        {
            key: 'active',
            label: '사용 여부',
            isPriority: true,
            render: ({ isActive }) => (
                <StatusBadge tone={isActive ? 'success' : 'neutral'} label={isActive ? SPOTIFY_ACTIVE_LABEL.ON : SPOTIFY_ACTIVE_LABEL.OFF} />
            ),
        },
        {
            key: 'linked',
            label: '로그인 연결',
            render: ({ isLinked }) => <StatusBadge tone={isLinked ? 'success' : 'warning'} label={isLinked ? '연결됨' : '끊김'} />,
        },
        createCountColumn({ key: 'keys', label: '키' }, KEYS, ({ keyCount }) => keyCount),
        createCountColumn({ key: 'widgets', label: '위젯' }, WIDGETS, ({ widgetTokenCount }) => widgetTokenCount),
        { key: 'createdAt', label: '만든 날', render: ({ createdAt }) => <Timestamp value={createdAt} format='date' /> },
    ]

    return (
        <ConsolePage
            title='Spotify 계정'
            scrollKey={createListSearch(query)}
            toolbar={
                <ListToolbar
                    {...address}
                    label='Spotify 계정'
                    search={{ label: '이메일이나 표시 이름', placeholder: '이메일, 표시 이름' }}
                    conditions={getSpotifyConditions({ query, userCondition })}>
                    <ListToggleGroup {...address} label='사용 여부' param='isActive' allLabel='전체' options={SPOTIFY_ACTIVE_OPTIONS} />
                </ListToolbar>
            }
            bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
            <ResourceTable
                {...address}
                label='Spotify 계정 목록'
                columns={columns}
                rows={isPastEnd ? undefined : data?.data}
                getRowId={({ id }) => id.toString()}
                getRowName={getAccountName}
                empty={{ title: '연결한 Spotify 계정이 없습니다', icon: <Music /> }}
                hasFailed={isError}
                isRefreshing={isPlaceholderData}
                onRetry={() => refetch()}
            />
        </ConsolePage>
    )
}
