import { queryOptions } from '@tanstack/react-query'
import {
    activateMySpotifyWidget,
    activateSpotifyWidget,
    deleteMySpotifyAccount,
    getMySpotifyAccounts,
    getMySpotifyKeys,
    getMySpotifyWidgets,
    getNowPlaying,
    getSpotifyAccounts,
    getSpotifyKeys,
    getSpotifyWidgets,
    issueSpotifyKey,
    issueSpotifyWidget,
    revokeMySpotifyKey,
    revokeMySpotifyWidget,
    revokeSpotifyKey,
    updateMySpotifyAccount,
} from '@entities/gumyo/spotify/spotify.api'
import type { SpotifyAccountListQuery, SpotifyKeyListQuery, SpotifyWidgetListQuery } from '@entities/gumyo/spotify/spotify.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { type ConsoleMutationFeedback, useConsoleMutation } from '@shared/gumyo/hooks/use-console-mutation'
import { useSecretMutation } from '@shared/gumyo/hooks/use-secret-mutation'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'

type WidgetActivation = Parameters<typeof activateSpotifyWidget>[0]
type ActivatedWidget = Awaited<ReturnType<typeof activateSpotifyWidget>>

const { MY_OVERVIEW, NOW_PLAYING, SPOTIFY_ACCOUNTS, SPOTIFY_KEYS, SPOTIFY_WIDGETS } = CONSOLE_QUERY_KEY

const MINE = 'mine'
const REVOKED_MESSAGE = '이미 폐기된 항목입니다.'
const ERROR_MESSAGE_BY_CODE = {
    NOT_FOUND: REVOKED_MESSAGE,
    SPOTIFY_WIDGET_TOKEN_NOT_FOUND: REVOKED_MESSAGE,
    SPOTIFY_ACCOUNT_NOT_FOUND: '이미 끊긴 계정입니다.',
}
const KEY_QUERY_KEYS = [SPOTIFY_KEYS.ALL, SPOTIFY_ACCOUNTS.ALL, MY_OVERVIEW.ALL]
const WIDGET_QUERY_KEYS = [SPOTIFY_WIDGETS.ALL, SPOTIFY_ACCOUNTS.ALL, MY_OVERVIEW.ALL]
const REVOKE_KEY_OPTIONS = {
    invalidate: KEY_QUERY_KEYS,
    successMessage: '키를 폐기했습니다.',
    toErrorMessage: (error: Error) => getConsoleErrorMessage(error, '키를 폐기하지 못했습니다.', ERROR_MESSAGE_BY_CODE),
}
const ACTIVATE_WIDGET_OPTIONS = {
    invalidate: [SPOTIFY_WIDGETS.ALL],
    toErrorMessage: (error: Error) => getConsoleErrorMessage(error, '위젯을 바꾸지 못했습니다.', ERROR_MESSAGE_BY_CODE),
}

export const spotifyAccountListQueryOptions = (query: SpotifyAccountListQuery, request?: HubRequest) =>
    queryOptions({ queryKey: SPOTIFY_ACCOUNTS.LIST(query), queryFn: () => getSpotifyAccounts(query, request) })

export const spotifyKeyListQueryOptions = (query: SpotifyKeyListQuery, request?: HubRequest) =>
    queryOptions({ queryKey: SPOTIFY_KEYS.LIST(query), queryFn: () => getSpotifyKeys(query, request) })

export const spotifyWidgetListQueryOptions = (query: SpotifyWidgetListQuery, request?: HubRequest) =>
    queryOptions({ queryKey: SPOTIFY_WIDGETS.LIST(query), queryFn: () => getSpotifyWidgets(query, request) })

export const mySpotifyAccountsQueryOptions = (request?: HubRequest) =>
    queryOptions({ queryKey: [...SPOTIFY_ACCOUNTS.ALL, MINE], queryFn: () => getMySpotifyAccounts(request) })

export const mySpotifyKeysQueryOptions = (request?: HubRequest) =>
    queryOptions({ queryKey: [...SPOTIFY_KEYS.ALL, MINE], queryFn: () => getMySpotifyKeys(request) })

export const mySpotifyWidgetsQueryOptions = (request?: HubRequest) =>
    queryOptions({ queryKey: [...SPOTIFY_WIDGETS.ALL, MINE], queryFn: () => getMySpotifyWidgets(request) })

/** What one account of the visitor plays now, or played last. It asks Spotify, so it is read once and only again on demand. */
export const nowPlayingQueryOptions = (accountId: number) =>
    queryOptions({
        queryKey: NOW_PLAYING.DETAIL(accountId),
        queryFn: () => getNowPlaying(accountId),
        retry: false,
        refetchOnReconnect: false,
        refetchOnWindowFocus: false,
    })

/** Takes the ID of a key of any user. */
export const useRevokeSpotifyKey = (feedback?: ConsoleMutationFeedback<number, Awaited<ReturnType<typeof revokeSpotifyKey>>>) =>
    useConsoleMutation({ ...REVOKE_KEY_OPTIONS, mutationFn: revokeSpotifyKey, ...feedback })

/** Takes the ID of a key of the visitor. */
export const useRevokeMySpotifyKey = (feedback?: ConsoleMutationFeedback<number, Awaited<ReturnType<typeof revokeMySpotifyKey>>>) =>
    useConsoleMutation({ ...REVOKE_KEY_OPTIONS, mutationFn: revokeMySpotifyKey, ...feedback })

/** Turns a widget of any user on or off. The caller shows the success, with an undo button. */
export const useActivateSpotifyWidget = (feedback?: ConsoleMutationFeedback<WidgetActivation, ActivatedWidget>) =>
    useConsoleMutation({ ...ACTIVATE_WIDGET_OPTIONS, mutationFn: activateSpotifyWidget, ...feedback })

/** Turns a widget of the visitor on or off. The caller shows the success, with an undo button. */
export const useActivateMySpotifyWidget = (feedback?: ConsoleMutationFeedback<WidgetActivation, ActivatedWidget>) =>
    useConsoleMutation({ ...ACTIVATE_WIDGET_OPTIONS, mutationFn: activateMySpotifyWidget, ...feedback })

/** Takes the ID of a widget of the visitor. */
export const useRevokeMySpotifyWidget = (feedback?: ConsoleMutationFeedback<number, Awaited<ReturnType<typeof revokeMySpotifyWidget>>>) =>
    useConsoleMutation({
        mutationFn: revokeMySpotifyWidget,
        invalidate: WIDGET_QUERY_KEYS,
        successMessage: '위젯을 폐기했습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '위젯을 폐기하지 못했습니다.', ERROR_MESSAGE_BY_CODE),
        ...feedback,
    })

/** Renames, pauses or resumes an account. The caller shows the success, because the sentence depends on the change. */
export const useUpdateMySpotifyAccount = (
    feedback?: ConsoleMutationFeedback<Parameters<typeof updateMySpotifyAccount>[0], Awaited<ReturnType<typeof updateMySpotifyAccount>>>,
) =>
    useConsoleMutation({
        mutationFn: updateMySpotifyAccount,
        invalidate: [SPOTIFY_ACCOUNTS.ALL, NOW_PLAYING.ALL],
        toErrorMessage: (error) => getConsoleErrorMessage(error, '계정을 바꾸지 못했습니다.', ERROR_MESSAGE_BY_CODE),
        ...feedback,
    })

/** Takes the ID of an account of the visitor. */
export const useDeleteMySpotifyAccount = (feedback?: ConsoleMutationFeedback<number, Awaited<ReturnType<typeof deleteMySpotifyAccount>>>) =>
    useConsoleMutation({
        mutationFn: deleteMySpotifyAccount,
        invalidate: [SPOTIFY_ACCOUNTS.ALL, SPOTIFY_KEYS.ALL, SPOTIFY_WIDGETS.ALL, MY_OVERVIEW.ALL],
        successMessage: '연동을 끊었습니다.',
        toErrorMessage: (error) => getConsoleErrorMessage(error, '연동을 끊지 못했습니다.', ERROR_MESSAGE_BY_CODE),
        ...feedback,
    })

export const useIssueSpotifyKey = () => useSecretMutation({ mutationFn: issueSpotifyKey, invalidate: KEY_QUERY_KEYS })

export const useIssueSpotifyWidget = () => useSecretMutation({ mutationFn: issueSpotifyWidget, invalidate: WIDGET_QUERY_KEYS })
