import type { SpotifyAccount } from '@entities/gumyo/spotify/spotify.schema'
import { createHubUrl } from '@shared/api/hub-url'

export const SPOTIFY_CONNECTION_PATH = '/manage/connections/spotify'
export const OWN_KEYS_PATH = '/manage/keys'

/** Creates the address of the hub that starts connecting an account. The way back is a full address, because the hub would read a path as its own. */
export const createSpotifyConnectUrl = (origin = window.location.origin) =>
    createHubUrl('/api/spotify/accounts/connect', { redirect: new URL(SPOTIFY_CONNECTION_PATH, origin).href })

export const getSpotifyAccountName = ({ displayName, spotifyUserId }: Pick<SpotifyAccount, 'displayName' | 'spotifyUserId'>) =>
    displayName ?? spotifyUserId
