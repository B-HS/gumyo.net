'use client'

import { useQuery } from '@tanstack/react-query'
import { Music, Plus, TriangleAlert } from 'lucide-react'
import { type FC, useRef, useState } from 'react'
import { myOverviewQueryOptions } from '@entities/gumyo/my-overview/my-overview.query'
import { mySpotifyAccountsQueryOptions, useDeleteMySpotifyAccount } from '@entities/gumyo/spotify/spotify.query'
import type { SpotifyAccount } from '@entities/gumyo/spotify/spotify.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { useConnectResult } from '@shared/gumyo/hooks/use-connect-result'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { ActionAlert } from '@shared/ui/action-alert'
import { BarButton } from '@shared/ui/bar-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { EmptyState } from '@shared/ui/empty-state'
import { formatCount } from '@shared/ui/format-count'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { RowList } from '@shared/ui/row-list'
import { Section } from '@shared/ui/section'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { NowPlaying } from '@widgets/gumyo/spotify-connection/now-playing.client'
import { SpotifyAccountRow } from '@widgets/gumyo/spotify-connection/spotify-account-row.client'
import { createSpotifyConnectUrl, getSpotifyAccountName, SPOTIFY_CONNECTION_PATH } from '@widgets/gumyo/spotify-connection/spotify-account-url'
import { SPOTIFY_CONNECT_ERROR_MESSAGE } from '@widgets/gumyo/spotify-connection/spotify-connect-error.constant'

const ACCOUNT_LIST_LABEL = '연결한 계정'

const connect = () => window.location.assign(createSpotifyConnectUrl())

const getDeleteDescription = ({ keyCount, widgetTokenCount }: SpotifyAccount) =>
    keyCount + widgetTokenCount === 0
        ? '이 계정에는 키와 위젯이 없습니다. 다시 쓰려면 새로 연결해야 합니다.'
        : `이 계정의 키 ${formatCount(keyCount)}개와 위젯 ${formatCount(widgetTokenCount)}개도 함께 사라집니다. 되돌릴 수 없습니다.`

export const SpotifyConnection: FC = () => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [deleteTarget, setDeleteTarget] = useState<SpotifyAccount | null>(null)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)

    const { data: accounts, isError, refetch } = useQuery(mySpotifyAccountsQueryOptions())
    const { data: overview } = useQuery(myOverviewQueryOptions())
    const { mutateAsync: deleteAccount } = useDeleteMySpotifyAccount()

    const isUnconfigured = overview?.services.spotify.isConfigured === false

    const handleAskDelete = (account: SpotifyAccount) => {
        setDeleteTarget(account)
        setIsDeleteOpen(true)
    }

    const handleDelete = async () => {
        if (deleteTarget === null) return true

        try {
            await deleteAccount(deleteTarget.id)
            return true
        } catch (error) {
            return isMissing(error)
        }
    }

    const handleDeleteCloseFocus = (event: Event) => {
        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-spotify-account='${deleteTarget?.id}']`)
        ;(button ?? contentRef.current)?.focus()
    }

    const renderAccounts = () => {
        if (accounts === undefined)
            return isError ? (
                <LoadError
                    {...LOAD_ERROR_LABELS}
                    title='계정을 불러오지 못했습니다'
                    variant='page'
                    nextFocusRef={contentRef}
                    onRetry={() => refetch()}
                />
            ) : (
                <ListSkeleton label='계정 불러오는 중' variant='double' count={3} hasTrailing />
            )

        if (accounts.length === 0)
            return <EmptyState title='연결한 Spotify 계정이 없습니다' description='계정을 연결하면 키와 위젯을 만들 수 있습니다.' icon={<Music />} />

        return (
            <>
                <Section title={ACCOUNT_LIST_LABEL}>
                    <RowList label={ACCOUNT_LIST_LABEL} hasClosingLine={false}>
                        {accounts.map((account) => (
                            <SpotifyAccountRow
                                key={account.id}
                                account={account}
                                canConnect={!isUnconfigured}
                                onConnect={connect}
                                onRequestDelete={() => handleAskDelete(account)}
                            />
                        ))}
                    </RowList>
                </Section>
                <NowPlaying accounts={accounts} />
            </>
        )
    }

    useConnectResult({ successMessage: 'Spotify 계정을 연결했습니다.', errorMessageByCode: SPOTIFY_CONNECT_ERROR_MESSAGE })

    return (
        <>
            <ConsolePage
                title='Spotify 연결'
                end={<BarButton label='Spotify 연결' icon={<Plus />} tone='primary' disabled={isUnconfigured} onClick={connect} />}
                bottom={
                    <ListFooter
                        pathname={SPOTIFY_CONNECTION_PATH}
                        query={{}}
                        pagination={accounts && { total: accounts.length }}
                        hasFailed={isError}
                    />
                }>
                <div
                    ref={contentRef}
                    role='group'
                    tabIndex={-1}
                    aria-label='Spotify 계정 영역'
                    className='flex grow flex-col focus-visible:-outline-offset-1'>
                    {isUnconfigured ? (
                        <div className='border-b border-border bg-card p-3.5'>
                            <ActionAlert
                                variant='warning'
                                icon={<TriangleAlert />}
                                title='지금은 Spotify 를 연결할 수 없습니다'
                                description='서버에 Spotify 설정이 없습니다. 이미 연결한 계정은 여기에서 정리할 수 있습니다.'
                            />
                        </div>
                    ) : null}
                    {renderAccounts()}
                </div>
            </ConsolePage>
            <ConfirmDialog
                open={isDeleteOpen}
                onOpenChange={setIsDeleteOpen}
                title={`'${deleteTarget ? getSpotifyAccountName(deleteTarget) : ''}' 계정의 연동을 끊을까요?`}
                description={deleteTarget ? getDeleteDescription(deleteTarget) : ''}
                cancelLabel='취소'
                confirmLabel='연동 끊기'
                onConfirm={handleDelete}
                onCloseAutoFocus={handleDeleteCloseFocus}
            />
        </>
    )
}
