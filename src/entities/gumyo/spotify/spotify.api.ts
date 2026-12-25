import { z } from 'zod'
import {
    issuedSpotifyKeySchema,
    issuedSpotifyWidgetSchema,
    nowPlayingSchema,
    ownedSpotifyAccountSchema,
    ownedSpotifyKeySchema,
    ownedSpotifyWidgetSchema,
    type SpotifyAccountChanges,
    type SpotifyAccountListQuery,
    spotifyAccountSchema,
    type SpotifyKeyInput,
    type SpotifyKeyListQuery,
    spotifyKeySchema,
    type SpotifyWidgetInput,
    type SpotifyWidgetListQuery,
    spotifyWidgetSchema,
} from '@entities/gumyo/spotify/spotify.schema'
import { createApiDataSchema, createApiPageSchema, entityIdSchema } from '@shared/api/api-envelope'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

type WidgetActivation = { id: number; isActive: boolean }

const ACCOUNT_PATH = '/api/spotify/accounts'
const KEY_PATH = '/api/spotify/keys'
const WIDGET_PATH = '/api/spotify/widget-tokens'
const NOW_PLAYING_PATH = '/api/spotify/now-playing'
const ADMIN_ACCOUNT_PATH = '/api/spotify/admin/accounts'
const ADMIN_KEY_PATH = '/api/spotify/admin/keys'
const ADMIN_WIDGET_PATH = '/api/spotify/admin/widget-tokens'

const accountPageApiSchema = createApiPageSchema(ownedSpotifyAccountSchema)
const keyPageApiSchema = createApiPageSchema(ownedSpotifyKeySchema)
const widgetPageApiSchema = createApiPageSchema(ownedSpotifyWidgetSchema)
const accountListApiSchema = createApiDataSchema(z.array(spotifyAccountSchema))
const keyListApiSchema = createApiDataSchema(z.array(spotifyKeySchema))
const widgetListApiSchema = createApiDataSchema(z.array(spotifyWidgetSchema))
const issuedKeyApiSchema = createApiDataSchema(issuedSpotifyKeySchema)
const issuedWidgetApiSchema = createApiDataSchema(issuedSpotifyWidgetSchema)
const nowPlayingApiSchema = createApiDataSchema(nowPlayingSchema)
const activatedApiSchema = createApiDataSchema(z.object({ id: entityIdSchema, isActive: z.boolean() }))
const revokedApiSchema = createApiDataSchema(z.object({ id: entityIdSchema }))
const deletedApiSchema = createApiDataSchema(z.object({ deleted: z.literal(true) }))
const updatedApiSchema = createApiDataSchema(z.object({ updated: z.literal(true) }))

export const getSpotifyAccounts = async (query: SpotifyAccountListQuery, request = fetchHub) =>
    request(ADMIN_ACCOUNT_PATH, accountPageApiSchema, query)

export const getSpotifyKeys = async (query: SpotifyKeyListQuery, request = fetchHub) => request(ADMIN_KEY_PATH, keyPageApiSchema, query)

export const revokeSpotifyKey = async (id: number) => clientFetch(createHubUrl(`${ADMIN_KEY_PATH}/${id}`), revokedApiSchema, { method: 'DELETE' })

export const getSpotifyWidgets = async (query: SpotifyWidgetListQuery, request = fetchHub) => request(ADMIN_WIDGET_PATH, widgetPageApiSchema, query)

export const activateSpotifyWidget = async ({ id, isActive }: WidgetActivation) =>
    clientFetch(createHubUrl(`${ADMIN_WIDGET_PATH}/${id}`), activatedApiSchema, { method: 'PATCH', body: { isActive } })

export const getMySpotifyAccounts = async (request = fetchHub) => request(ACCOUNT_PATH, accountListApiSchema)

/** Changes only what is given. A `displayName` of `null` goes back to the name that Spotify knows. */
export const updateMySpotifyAccount = async ({ id, changes }: { id: number; changes: SpotifyAccountChanges }) =>
    clientFetch(createHubUrl(`${ACCOUNT_PATH}/${id}`), updatedApiSchema, { method: 'PATCH', body: changes })

/** Disconnects the account. Its keys and widgets are deleted with it. */
export const deleteMySpotifyAccount = async (id: number) => clientFetch(createHubUrl(`${ACCOUNT_PATH}/${id}`), deletedApiSchema, { method: 'DELETE' })

export const getNowPlaying = async (accountId: number) => fetchHub(NOW_PLAYING_PATH, nowPlayingApiSchema, { accountId })

export const getMySpotifyKeys = async (request = fetchHub) => request(KEY_PATH, keyListApiSchema)

export const issueSpotifyKey = async ({ spotifyAccountId, name, expiresInDays }: SpotifyKeyInput) =>
    clientFetch(createHubUrl(KEY_PATH), issuedKeyApiSchema, { method: 'POST', body: { spotifyAccountId, name, expiresInDays } })

export const revokeMySpotifyKey = async (id: number) => clientFetch(createHubUrl(`${KEY_PATH}/${id}`), deletedApiSchema, { method: 'DELETE' })

export const getMySpotifyWidgets = async (request = fetchHub) => request(WIDGET_PATH, widgetListApiSchema)

export const issueSpotifyWidget = async ({ spotifyAccountId, name }: SpotifyWidgetInput) =>
    clientFetch(createHubUrl(WIDGET_PATH), issuedWidgetApiSchema, { method: 'POST', body: { spotifyAccountId, name } })

export const activateMySpotifyWidget = async ({ id, isActive }: WidgetActivation) =>
    clientFetch(createHubUrl(`${WIDGET_PATH}/${id}/active`), activatedApiSchema, { method: 'PATCH', body: { isActive } })

export const revokeMySpotifyWidget = async (id: number) => clientFetch(createHubUrl(`${WIDGET_PATH}/${id}`), deletedApiSchema, { method: 'DELETE' })
