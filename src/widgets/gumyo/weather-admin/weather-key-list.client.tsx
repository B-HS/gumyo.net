'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Ellipsis, Gauge, KeyRound, ScrollText, Trash2 } from 'lucide-react'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { useRevokeWeatherKey, weatherKeyListQueryOptions } from '@entities/gumyo/weather/weather.query'
import type { OwnedWeatherKey, WeatherKeyListQuery } from '@entities/gumyo/weather/weather.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UsageMeter } from '@features/gumyo/usage-meter/usage-meter'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { WeatherLimitDialog } from '@widgets/gumyo/weather-admin/weather-limit-dialog.client'

export type WeatherKeyListProps = {
    query: WeatherKeyListQuery
    /** Whether the viewer has `weather:write`. */
    canWrite: boolean
    /** Whether the viewer has `weather:delete`. */
    canDelete: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const PATHNAME = '/admin/weather/keys'
const REQUEST_LIST_PATH = '/admin/weather/logs'

const getKeyName = ({ id, name }: Pick<OwnedWeatherKey, 'id' | 'name'>) => name ?? `키 ${id}`

export const WeatherKeyList: FC<WeatherKeyListProps> = ({ query, canWrite, canDelete, canOpenUsers }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [target, setTarget] = useState<OwnedWeatherKey | null>(null)
    const [openDialog, setOpenDialog] = useState<'limit' | 'revoke' | null>(null)

    const { data, dataUpdatedAt, isError, isPlaceholderData, refetch } = useQuery({
        ...weatherKeyListQueryOptions(query),
        placeholderData: keepPreviousData,
    })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(PATHNAME, query, { page }),
    })
    const userCondition = useUserCondition({
        userId: query.userId,
        canOpenUsers,
        firstEmail: isPlaceholderData ? undefined : data?.data[0]?.userEmail,
    })
    const { mutateAsync: revoke } = useRevokeWeatherKey()

    const address = { pathname: PATHNAME, query }

    const handleOpen = (dialog: 'limit' | 'revoke', weatherKey: OwnedWeatherKey) => {
        setTarget(weatherKey)
        setOpenDialog(dialog)
    }

    const handleRevoke = async () => {
        if (target === null) return true

        try {
            await revoke(target.id)
            return true
        } catch (error) {
            return isMissing(error)
        }
    }

    const handleRevokeCloseFocus = (event: Event) => {
        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-weather-key='${target?.id}']`)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(button ?? table)?.focus()
    }

    const createMenuItems = (weatherKey: OwnedWeatherKey): ActionMenuItem[] => [
        ...(canWrite ? [{ key: 'limit', label: '한도 바꾸기', icon: <Gauge />, onSelect: () => handleOpen('limit', weatherKey) }] : []),
        {
            key: 'requests',
            label: '요청 보기',
            icon: <ScrollText />,
            href: createListHref(REQUEST_LIST_PATH, {}, { keyId: weatherKey.id }),
        },
        ...(canDelete
            ? [{ key: 'revoke', label: '폐기', icon: <Trash2 />, isDestructive: true, onSelect: () => handleOpen('revoke', weatherKey) }]
            : []),
    ]

    const columns: readonly ResourceTableColumn<OwnedWeatherKey>[] = [
        {
            key: 'user',
            label: '소유자',
            isPriority: true,
            render: ({ userId, userEmail }) => <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />,
        },
        {
            key: 'name',
            label: '이름',
            render: ({ name }) =>
                name === null ? null : (
                    <span title={name} className='block max-w-56 truncate leading-normal font-medium'>
                        {name}
                    </span>
                ),
        },
        {
            key: 'usage',
            label: '최근 24시간 사용',
            sortKey: 'usage',
            firstOrder: 'desc',
            render: (weatherKey) => (
                <UsageMeter used={weatherKey.todayUsage} limit={weatherKey.dailyLimit} label={`${getKeyName(weatherKey)} 최근 24시간 사용`} />
            ),
        },
        {
            key: 'expiresAt',
            label: '만료',
            render: ({ expiresAt }) =>
                expiresAt === null ? null : (
                    <span className='inline-flex items-center gap-1.5 whitespace-nowrap'>
                        <Timestamp value={expiresAt} format='date' />
                        {Date.parse(expiresAt) <= dataUpdatedAt ? <span className='text-2xs text-destructive'>지남</span> : null}
                    </span>
                ),
        },
        {
            key: 'lastUsedAt',
            label: '마지막 사용',
            sortKey: 'lastUsedAt',
            firstOrder: 'desc',
            render: ({ lastUsedAt }) => (lastUsedAt === null ? null : <Timestamp value={lastUsedAt} />),
        },
        {
            key: 'createdAt',
            label: '만든 날',
            sortKey: 'createdAt',
            firstOrder: 'desc',
            render: ({ createdAt }) => <Timestamp value={createdAt} format='date' />,
        },
        {
            key: 'menu',
            label: '메뉴',
            isPriority: true,
            className: 'w-10 px-0! text-center',
            render: (weatherKey) => (
                <ActionMenu
                    items={createMenuItems(weatherKey)}
                    trigger={
                        <Button
                            variant='ghost'
                            size='bar-icon'
                            aria-label={`${weatherKey.userEmail} ${getKeyName(weatherKey)} 메뉴`}
                            data-weather-key={weatherKey.id}
                            className='w-10 text-muted-foreground hover:text-foreground'>
                            <Ellipsis aria-hidden='true' />
                        </Button>
                    }
                />
            ),
        },
    ]

    return (
        <>
            <ConsolePage
                title='날씨 API 키'
                scrollKey={createListSearch({ ...query, sort: undefined, order: undefined })}
                toolbar={
                    <ListToolbar
                        {...address}
                        label='날씨 API 키'
                        search={{ label: '이메일이나 이름', placeholder: '이메일, 이름' }}
                        conditions={userCondition ? [userCondition] : []}
                    />
                }
                bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
                <div ref={contentRef} className='flex grow flex-col'>
                    <ResourceTable
                        {...address}
                        label='날씨 API 키 목록'
                        columns={columns}
                        rows={isPastEnd ? undefined : data?.data}
                        getRowId={({ id }) => id.toString()}
                        getRowName={getKeyName}
                        defaultSort={{ key: 'createdAt', order: 'desc' }}
                        empty={{ title: '날씨 API 키가 없습니다', icon: <KeyRound /> }}
                        hasFailed={isError}
                        isRefreshing={isPlaceholderData}
                        onRetry={() => refetch()}
                    />
                </div>
            </ConsolePage>
            {target ? (
                <>
                    <WeatherLimitDialog
                        weatherKey={target}
                        open={openDialog === 'limit'}
                        onOpenChange={(isOpen) => setOpenDialog(isOpen ? 'limit' : null)}
                    />
                    <ConfirmDialog
                        open={openDialog === 'revoke'}
                        onOpenChange={(isOpen) => setOpenDialog(isOpen ? 'revoke' : null)}
                        title={`'${getKeyName(target)}' 키를 폐기할까요?`}
                        description={`${target.userEmail}의 키입니다. 최근 24시간에 ${formatCount(target.todayUsage)}번 호출했습니다. 폐기하면 이 키를 쓰는 곳에서 날씨를 읽을 수 없고 되돌릴 수 없습니다.`}
                        cancelLabel='취소'
                        confirmLabel='폐기'
                        onConfirm={handleRevoke}
                        onCloseAutoFocus={handleRevokeCloseFocus}
                    />
                </>
            ) : null}
        </>
    )
}
