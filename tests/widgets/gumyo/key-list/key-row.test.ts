import { expect, test } from 'bun:test'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import {
    getExpiryWarningDays,
    getKeyName,
    keyListQuerySchema,
    selectKeyRows,
    toApiTokenRow,
    toSpotifyKeyRow,
    toWeatherKeyRow,
    toWidgetRow,
} from '@widgets/gumyo/key-list/key-row'

const NOW = Date.parse('2026-01-10T00:00:00.000Z')
const createdAt = (day: number) => `2026-01-0${day}T00:00:00.000Z`
const ACCOUNT = {
    id: 5,
    spotifyUserId: 'demo',
    displayName: 'Demo 계정',
    email: null,
    isActive: true,
    isLinked: true,
    keyCount: 1,
    widgetTokenCount: 1,
    createdAt: createdAt(1),
    updatedAt: createdAt(1),
}
const ROWS = [
    toApiTokenRow({ id: 1, name: '나', expiresAt: null, lastUsedAt: null, createdAt: createdAt(1) }),
    toWeatherKeyRow({ id: 1, name: '가', dailyLimit: 10, todayUsage: 3, expiresAt: createdAt(9), lastUsedAt: createdAt(4), createdAt: createdAt(3) }),
    toSpotifyKeyRow({ id: 1, spotifyAccountId: 5, name: null, expiresAt: null, lastUsedAt: createdAt(5), createdAt: createdAt(2) }, [ACCOUNT]),
    toWidgetRow({ id: 1, spotifyAccountId: 6, name: 'Blog', isActive: false, createdAt: createdAt(4) }, [ACCOUNT]),
]
const select = (search: string) => selectKeyRows(ROWS, parseListQuery(keyListQuerySchema, search)).map(({ kind }) => kind)

test('번호가 같아도 종류로 행을 나누고, 이름이 없으면 종류와 번호로 부른다', () => {
    expect(ROWS.map(({ rowId }) => rowId)).toEqual(['api-token-1', 'weather-1', 'spotify-1', 'widget-1'])
    expect(ROWS.map(getKeyName)).toEqual(['나', '가', 'Spotify 키 1', 'Blog'])
    expect(ROWS.map(({ accountName }) => accountName)).toEqual([null, null, 'Demo 계정', null])
})

test('처음에는 최근에 만든 순서이고, 값이 없는 행은 어느 순서에서나 뒤에 온다', () => {
    expect(select('')).toEqual(['widget', 'weather', 'spotify', 'api-token'])
    expect(select('sort=lastUsedAt&order=asc').slice(0, 2)).toEqual(['weather', 'spotify'])
    expect(select('sort=lastUsedAt&order=desc').slice(0, 2)).toEqual(['spotify', 'weather'])
    expect(select('sort=name&order=asc').at(-1)).toBe('spotify')
    expect(select('sort=name&order=desc').at(-1)).toBe('spotify')
})

test('이름과 계정에서 대소문자를 가리지 않고 찾는다', () => {
    expect(select('q=blog')).toEqual(['widget'])
    expect(select('q=demo')).toEqual(['spotify'])
})

test('만료는 14일 안부터 알린다', () => {
    const inDays = (days: number) => getExpiryWarningDays(new Date(NOW + days * 86_400_000).toISOString(), NOW)
    expect([inDays(-1), inDays(0), inDays(0.5), inDays(14), inDays(14.1)]).toEqual([0, 0, 1, 14, null])
    expect(getExpiryWarningDays(null, NOW)).toBeNull()
})
