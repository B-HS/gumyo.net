import { z } from 'zod'
import type { ApiToken } from '@entities/gumyo/api-token/api-token.schema'
import type { SpotifyAccount, SpotifyKey, SpotifyWidget } from '@entities/gumyo/spotify/spotify.schema'
import type { WeatherKey } from '@entities/gumyo/weather/weather.schema'
import { createEnumParam, SORT_ORDERS, type SortOrder, textParam } from '@shared/gumyo/lib/list-query'

export const KEY_KINDS = ['api-token', 'weather', 'spotify', 'widget'] as const
export const KEY_SORTS = ['name', 'usage', 'lastUsedAt', 'expiresAt', 'createdAt'] as const
export const DEFAULT_KEY_SORT = { key: 'createdAt', order: 'desc' } as const satisfies { key: KeySort; order: SortOrder }

export type KeyKind = (typeof KEY_KINDS)[number]
export type KeySort = (typeof KEY_SORTS)[number]

/** One key of any kind. A value that the kind does not have is `null`. */
export type KeyRow = {
    /** Unique among all kinds, unlike `credentialId`. */
    rowId: string
    credentialId: number
    kind: KeyKind
    name: string | null
    accountName: string | null
    usage: { used: number; limit: number } | null
    lastUsedAt: string | null
    expiresAt: string | null
    createdAt: string
    isActive: boolean | null
}

export const KEY_KIND_LABEL = { 'api-token': 'API 토큰', 'weather': '날씨 키', 'spotify': 'Spotify 키', 'widget': '위젯' } as const satisfies Record<
    KeyKind,
    string
>

/** Conditions in the address of the key list. The hub sends every key of the visitor, so the screen searches and sorts them. */
export const keyListQuerySchema = z.object({
    q: textParam,
    kind: createEnumParam(KEY_KINDS),
    sort: createEnumParam(KEY_SORTS),
    order: createEnumParam(SORT_ORDERS),
})

export type KeyListQuery = z.infer<typeof keyListQuerySchema>

const MS_PER_DAY = 24 * 60 * 60 * 1000
const EXPIRY_WARNING_DAYS = 14

type Credential = { id: number; name: string | null; createdAt: string }

const createRow = (kind: KeyKind, { id, name, createdAt }: Credential, values: Partial<KeyRow> = {}): KeyRow => ({
    rowId: `${kind}-${id}`,
    credentialId: id,
    kind,
    name,
    accountName: null,
    usage: null,
    lastUsedAt: null,
    expiresAt: null,
    createdAt,
    isActive: null,
    ...values,
})

export const getSpotifyAccountName = ({ displayName, email, spotifyUserId }: Pick<SpotifyAccount, 'displayName' | 'email' | 'spotifyUserId'>) =>
    displayName ?? email ?? spotifyUserId

const findAccountName = (accounts: readonly SpotifyAccount[] | undefined, accountId: number) => {
    const account = accounts?.find(({ id }) => id === accountId)
    return account ? getSpotifyAccountName(account) : null
}

export const toApiTokenRow = (token: ApiToken) => createRow('api-token', token, { lastUsedAt: token.lastUsedAt, expiresAt: token.expiresAt })

export const toWeatherKeyRow = (key: WeatherKey) =>
    createRow('weather', key, { usage: { used: key.todayUsage, limit: key.dailyLimit }, lastUsedAt: key.lastUsedAt, expiresAt: key.expiresAt })

export const toSpotifyKeyRow = (key: SpotifyKey, accounts?: readonly SpotifyAccount[]) =>
    createRow('spotify', key, {
        accountName: findAccountName(accounts, key.spotifyAccountId),
        lastUsedAt: key.lastUsedAt,
        expiresAt: key.expiresAt,
    })

export const toWidgetRow = (widget: SpotifyWidget, accounts?: readonly SpotifyAccount[]) =>
    createRow('widget', widget, { accountName: findAccountName(accounts, widget.spotifyAccountId), isActive: widget.isActive })

/** Name for buttons and dialogs. A key without a name is told apart by its number. */
export const getKeyName = ({ kind, credentialId, name }: Pick<KeyRow, 'kind' | 'credentialId' | 'name'>) =>
    name ?? `${KEY_KIND_LABEL[kind]} ${credentialId}`

const toSearchText = (text: string) => text.normalize('NFC').toLocaleLowerCase('ko-KR')

const matchesKeyword = (row: KeyRow, keyword: string) =>
    [getKeyName(row), row.accountName ?? ''].some((text) => toSearchText(text).includes(toSearchText(keyword)))

const SORT_VALUE = {
    name: ({ name }) => name,
    usage: ({ usage }) => usage?.used ?? null,
    lastUsedAt: ({ lastUsedAt }) => lastUsedAt && Date.parse(lastUsedAt),
    expiresAt: ({ expiresAt }) => expiresAt && Date.parse(expiresAt),
    createdAt: ({ createdAt }) => Date.parse(createdAt),
} as const satisfies Record<KeySort, (row: KeyRow) => string | number | null>

const compareValues = (a: string | number, b: string | number) =>
    typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'ko-KR')

/** Rows that match the search word, in the order of the address. A key without the sorted value comes last in either order. */
export const selectKeyRows = (rows: readonly KeyRow[], { q, sort = DEFAULT_KEY_SORT.key, order = DEFAULT_KEY_SORT.order }: KeyListQuery) => {
    const readValue = SORT_VALUE[sort]
    const direction = order === 'asc' ? 1 : -1

    return rows
        .filter((row) => q === undefined || matchesKeyword(row, q))
        .toSorted((a, b) => {
            const [first, second] = [readValue(a), readValue(b)]
            if (first === null || second === null) return Number(first === null) - Number(second === null)
            return compareValues(first, second) * direction
        })
}

/** Days until the key ends, rounded up. `0` means that it has ended, and `null` that the end is far away or never comes. */
export const getExpiryWarningDays = (expiresAt: string | null, now: number) => {
    if (expiresAt === null) return null
    const days = Math.max(0, Math.ceil((Date.parse(expiresAt) - now) / MS_PER_DAY))
    return days > EXPIRY_WARNING_DAYS ? null : days
}
