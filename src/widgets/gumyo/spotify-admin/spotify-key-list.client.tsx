'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { KeyRound, Trash2 } from 'lucide-react'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { spotifyKeyListQueryOptions, useRevokeSpotifyKey } from '@entities/gumyo/spotify/spotify.query'
import type { OwnedSpotifyKey, SpotifyKeyListQuery } from '@entities/gumyo/spotify/spotify.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { getSpotifyConditions } from '@widgets/gumyo/spotify-admin/get-spotify-conditions'
import { SPOTIFY_ADMIN_PATH } from '@widgets/gumyo/spotify-admin/spotify-admin.constant'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'

type SpotifyKeyListProps = {
    query: SpotifyKeyListQuery
    /** Whether the viewer has `spotify:delete`. */
    canDelete: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const { KEYS } = SPOTIFY_ADMIN_PATH

const getKeyName = ({ name, accountName }: OwnedSpotifyKey) => name ?? `${accountName}의 이름 없는 키`

export const SpotifyKeyList: FC<SpotifyKeyListProps> = ({ query, canDelete, canOpenUsers }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [revokeTarget, setRevokeTarget] = useState<OwnedSpotifyKey | null>(null)
    const [isRevokeOpen, setIsRevokeOpen] = useState(false)

    const { data, isError, isPlaceholderData, refetch } = useQuery({ ...spotifyKeyListQueryOptions(query), placeholderData: keepPreviousData })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(KEYS, query, { page }),
    })
    const firstRow = isPlaceholderData ? undefined : data?.data[0]
    const userCondition = useUserCondition({ userId: query.userId, canOpenUsers, firstEmail: firstRow?.userEmail })
    const { mutateAsync: revoke } = useRevokeSpotifyKey()

    const address = { pathname: KEYS, query }

    const handleAskRevoke = (key: OwnedSpotifyKey) => {
        setRevokeTarget(key)
        setIsRevokeOpen(true)
    }

    const handleRevoke = async () => {
        if (revokeTarget === null) return true

        try {
            await revoke(revokeTarget.id)
            return true
        } catch (error) {
            return isMissing(error)
        }
    }

    const handleRevokeCloseFocus = (event: Event) => {
        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-key-revoke='${revokeTarget?.id}']`)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(button ?? table)?.focus()
    }

    const revokeColumn: ResourceTableColumn<OwnedSpotifyKey> = {
        key: 'revoke',
        label: '폐기',
        isPriority: true,
        className: 'w-10 px-0! text-center',
        render: (key) => (
            <Button
                variant='ghost'
                size='bar-icon'
                aria-label={`${getKeyName(key)} 폐기`}
                data-key-revoke={key.id}
                onClick={() => handleAskRevoke(key)}
                className='w-10 text-muted-foreground hover:text-destructive'>
                <Trash2 aria-hidden='true' />
            </Button>
        ),
    }
    const columns: readonly ResourceTableColumn<OwnedSpotifyKey>[] = [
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
        { key: 'expiresAt', label: '만료', render: ({ expiresAt }) => expiresAt && <Timestamp value={expiresAt} format='date' /> },
        { key: 'lastUsedAt', label: '마지막 사용', render: ({ lastUsedAt }) => lastUsedAt && <Timestamp value={lastUsedAt} /> },
        { key: 'createdAt', label: '만든 날', render: ({ createdAt }) => <Timestamp value={createdAt} format='date' /> },
        ...(canDelete ? [revokeColumn] : []),
    ]

    return (
        <>
            <ConsolePage
                title='Spotify API 키'
                scrollKey={createListSearch(query)}
                toolbar={
                    <ListToolbar
                        {...address}
                        label='API 키'
                        search={{ label: '이름이나 이메일', placeholder: '이름, 이메일' }}
                        conditions={getSpotifyConditions({ query, userCondition, accountName: firstRow?.accountName })}
                    />
                }
                bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
                <div ref={contentRef} className='flex grow flex-col'>
                    <ResourceTable
                        {...address}
                        label='API 키 목록'
                        columns={columns}
                        rows={isPastEnd ? undefined : data?.data}
                        getRowId={({ id }) => id.toString()}
                        getRowName={getKeyName}
                        empty={{ title: 'API 키가 없습니다', icon: <KeyRound /> }}
                        hasFailed={isError}
                        isRefreshing={isPlaceholderData}
                        onRetry={() => refetch()}
                    />
                </div>
            </ConsolePage>
            <ConfirmDialog
                open={isRevokeOpen}
                onOpenChange={setIsRevokeOpen}
                title={`'${revokeTarget ? getKeyName(revokeTarget) : ''}' 키를 폐기할까요?`}
                description={`${revokeTarget?.userEmail ?? '사용자'}의 키입니다. 이 키를 쓰는 프로그램이 바로 멈춥니다. 되돌릴 수 없습니다.`}
                cancelLabel='취소'
                confirmLabel='폐기'
                onConfirm={handleRevoke}
                onCloseAutoFocus={handleRevokeCloseFocus}
            />
        </>
    )
}
