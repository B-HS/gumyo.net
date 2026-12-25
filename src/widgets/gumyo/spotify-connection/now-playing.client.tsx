'use client'

import { useIsFetching, useQueryClient } from '@tanstack/react-query'
import { RotateCw } from 'lucide-react'
import type { FC } from 'react'
import type { SpotifyAccount } from '@entities/gumyo/spotify/spotify.schema'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { RowList } from '@shared/ui/row-list'
import { Section } from '@shared/ui/section'
import { NowPlayingRow } from '@widgets/gumyo/spotify-connection/now-playing-row.client'

type NowPlayingProps = { accounts: readonly SpotifyAccount[] }

const TITLE = '지금 듣는 곡'
const NOW_PLAYING_FILTER = { queryKey: CONSOLE_QUERY_KEY.NOW_PLAYING.ALL }

/** Shows by a song that each connection works. It asks Spotify, so it reads once and then only when the button is pressed. */
export const NowPlaying: FC<NowPlayingProps> = ({ accounts }) => {
    const queryClient = useQueryClient()
    const isReading = useIsFetching(NOW_PLAYING_FILTER) > 0

    return (
        <Section
            title={TITLE}
            end={
                <BarIconButton
                    label={`${TITLE} 다시 읽기`}
                    isBusy={isReading}
                    disabled={!accounts.some(({ isActive, isLinked }) => isActive && isLinked)}
                    onClick={() => void queryClient.refetchQueries({ ...NOW_PLAYING_FILTER, type: 'active' })}>
                    <RotateCw aria-hidden='true' />
                </BarIconButton>
            }>
            <RowList label={TITLE}>
                {accounts.map((account) => (
                    <NowPlayingRow key={account.id} account={account} />
                ))}
            </RowList>
        </Section>
    )
}
