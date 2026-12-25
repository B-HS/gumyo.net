'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Music } from 'lucide-react'
import type { FC } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@sharpening/core/components/avatar'
import { getNowPlaying } from '@entities/gumyo/spotify/spotify.api'
import { nowPlayingQueryOptions } from '@entities/gumyo/spotify/spotify.query'
import type { NowPlaying, SpotifyAccount } from '@entities/gumyo/spotify/spotify.schema'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { ListRow } from '@shared/ui/list-row'
import { Timestamp } from '@shared/ui/timestamp'
import { getSpotifyAccountName } from '@widgets/gumyo/spotify-connection/spotify-account-url'

type NowPlayingRowProps = { account: SpotifyAccount }

type NowPlayingState = { data: NowPlaying | undefined; error: Error | null }

const getMessage = ({ isActive, isLinked }: SpotifyAccount, { data, error }: NowPlayingState) => {
    if (!isLinked) return '연결이 끊겼습니다. 다시 연결하세요.'
    if (!isActive) return '사용을 꺼 둔 계정입니다.'
    if (error) return getConsoleErrorMessage(error, '지금 듣는 곡을 읽지 못했습니다. 잠시 뒤 다시 읽으세요.')
    return data ? '최근에 들은 곡이 없습니다.' : '불러오는 중'
}

/** What one account plays, or played last. A failure may mean that Spotify withdrew the permission, so the accounts are then read again. */
export const NowPlayingRow: FC<NowPlayingRowProps> = ({ account }) => {
    const { id, isActive, isLinked } = account

    const queryClient = useQueryClient()
    const isReadable = isActive && isLinked
    const { data, error } = useQuery({
        ...nowPlayingQueryOptions(id),
        enabled: isReadable,
        queryFn: async () => {
            try {
                return await getNowPlaying(id)
            } catch (cause) {
                void queryClient.invalidateQueries({ queryKey: CONSOLE_QUERY_KEY.SPOTIFY_ACCOUNTS.ALL })
                throw cause
            }
        },
    })

    const accountName = getSpotifyAccountName(account)
    const track = isReadable && !error ? data?.track : null
    const lastPlayedAt = data?.lastPlayedAt
    const cover = (
        <Avatar className='size-8'>
            {track?.albumArt ? <AvatarImage src={track.albumArt} alt='' /> : null}
            <AvatarFallback aria-hidden='true'>
                <Music className='size-3.5' />
            </AvatarFallback>
        </Avatar>
    )

    if (!track) return <ListRow leading={cover} title={accountName} description={getMessage(account, { data, error })} />

    const description = [accountName, track.artist, track.album].filter(Boolean).join(' · ')

    return (
        <ListRow
            leading={cover}
            title={track.name}
            linkTitle={`${track.name}\n${description}`}
            description={description}
            href={track.externalUrl ?? undefined}
            isExternal
            trailing={
                data?.isPlaying ? (
                    <StatusBadge tone='success' label='재생 중' />
                ) : (
                    <>
                        <span className='max-sm:hidden'>마지막 재생</span>
                        {lastPlayedAt ? <Timestamp value={lastPlayedAt} titlePrefix='마지막 재생' /> : null}
                    </>
                )
            }
        />
    )
}
