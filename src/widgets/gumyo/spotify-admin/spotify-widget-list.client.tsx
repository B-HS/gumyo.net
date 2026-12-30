'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Music } from 'lucide-react'
import type { FC } from 'react'
import { spotifyWidgetListQueryOptions } from '@entities/gumyo/spotify/spotify.query'
import type { OwnedSpotifyWidget, SpotifyWidgetListQuery } from '@entities/gumyo/spotify/spotify.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { SpotifyWidgetSwitch } from '@features/gumyo/widget-switch/spotify-widget-switch.client'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { getSpotifyConditions } from '@widgets/gumyo/spotify-admin/get-spotify-conditions'
import { SPOTIFY_ACTIVE_LABEL, SPOTIFY_ACTIVE_OPTIONS, SPOTIFY_ADMIN_PATH } from '@widgets/gumyo/spotify-admin/spotify-admin.constant'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'

type SpotifyWidgetListProps = {
    query: SpotifyWidgetListQuery
    /** Whether the viewer has `spotify:write`. */
    canWrite: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const { WIDGETS } = SPOTIFY_ADMIN_PATH

const getWidgetName = ({ name, accountName }: OwnedSpotifyWidget) => name ?? `${accountName}의 이름 없는 위젯`

export const SpotifyWidgetList: FC<SpotifyWidgetListProps> = ({ query, canWrite, canOpenUsers }) => {
    const { data, isError, isPlaceholderData, refetch } = useQuery({ ...spotifyWidgetListQueryOptions(query), placeholderData: keepPreviousData })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(WIDGETS, query, { page }),
    })
    const firstRow = isPlaceholderData ? undefined : data?.data[0]
    const userCondition = useUserCondition({ userId: query.userId, canOpenUsers, firstEmail: firstRow?.userEmail })

    const address = { pathname: WIDGETS, query }

    const columns: readonly ResourceTableColumn<OwnedSpotifyWidget>[] = [
        {
            key: 'user',
            label: '사용자',
            render: ({ userId, userEmail }) => <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />,
        },
        {
            key: 'account',
            label: '계정',
            render: ({ accountName }) => (
                <span title={accountName} className='block max-w-40 truncate leading-normal'>
                    {accountName}
                </span>
            ),
        },
        {
            key: 'name',
            label: '이름',
            isPriority: true,
            render: ({ name }) =>
                name === null ? null : (
                    <span title={name} className='block max-w-40 truncate leading-normal'>
                        {name}
                    </span>
                ),
        },
        {
            key: 'active',
            label: '사용',
            isPriority: true,
            render: (widget) =>
                canWrite ? (
                    <SpotifyWidgetSwitch scope='all' widgetId={widget.id} widgetName={getWidgetName(widget)} isActive={widget.isActive} />
                ) : (
                    <StatusBadge
                        tone={widget.isActive ? 'success' : 'neutral'}
                        label={widget.isActive ? SPOTIFY_ACTIVE_LABEL.ON : SPOTIFY_ACTIVE_LABEL.OFF}
                    />
                ),
        },
        { key: 'createdAt', label: '만든 날', render: ({ createdAt }) => <Timestamp value={createdAt} format='date' /> },
        { key: 'updatedAt', label: '바꾼 날', render: ({ updatedAt }) => <Timestamp value={updatedAt} format='date' /> },
    ]

    return (
        <ConsolePage
            title='Spotify 위젯 토큰'
            scrollKey={createListSearch(query)}
            toolbar={
                <ListToolbar
                    {...address}
                    label='위젯 토큰'
                    search={{ label: '이름이나 이메일', placeholder: '이름, 이메일' }}
                    conditions={getSpotifyConditions({ query, userCondition, accountName: firstRow?.accountName })}>
                    <ListToggleGroup {...address} label='사용 여부' param='isActive' allLabel='전체' options={SPOTIFY_ACTIVE_OPTIONS} />
                </ListToolbar>
            }
            bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
            <ResourceTable
                {...address}
                label='위젯 토큰 목록'
                columns={columns}
                rows={isPastEnd ? undefined : data?.data}
                getRowId={({ id }) => id.toString()}
                getRowName={getWidgetName}
                empty={{ title: '위젯 토큰이 없습니다', icon: <Music /> }}
                hasFailed={isError}
                isRefreshing={isPlaceholderData}
                onRetry={() => refetch()}
            />
        </ConsolePage>
    )
}
