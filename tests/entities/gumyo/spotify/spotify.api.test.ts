import { afterEach, describe, expect, mock, test } from 'bun:test'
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
import { spotifyAccountListQuerySchema, spotifyKeyListQuerySchema, spotifyWidgetListQuerySchema } from '@entities/gumyo/spotify/spotify.schema'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const createdAt = '2026-12-25T00:30:00.000Z'
const account = {
    id: 1,
    spotifyUserId: 'listener',
    displayName: null,
    email: null,
    isActive: true,
    isLinked: false,
    keyCount: 1,
    widgetTokenCount: 2,
    createdAt,
    updatedAt: createdAt,
}
const key = { id: 2, spotifyAccountId: 1, name: null, expiresAt: null, lastUsedAt: null, createdAt }
const widget = { id: 3, spotifyAccountId: 1, name: '블로그', isActive: true, createdAt }
const owner = { userId: 'u1', userEmail: 'user@example.com' }

const readAnswer = (path: string): unknown => {
    if (path.includes('accounts')) return account
    return path.includes('widget-tokens') ? { ...widget, updatedAt: createdAt } : key
}

afterEach(() => mock.restore())

describe('Spotify 목록', () => {
    test('관리자 목록은 주인과 계정 이름을 함께 받는다', async () => {
        const pagination = { page: 1, limit: 20, total: 1, totalPages: 1 }
        const calls = stubHub(({ path }) =>
            Response.json({ success: true, data: [Object.assign({ accountName: 'listener' }, owner, readAnswer(path))], pagination }),
        )

        expect((await getSpotifyAccounts(parseListQuery(spotifyAccountListQuerySchema, '?isActive=false'))).data).toEqual([{ ...account, ...owner }])
        expect((await getSpotifyKeys(parseListQuery(spotifyKeyListQuerySchema, '?accountId=1'))).data).toEqual([
            { ...key, ...owner, accountName: 'listener' },
        ])
        expect((await getSpotifyWidgets(parseListQuery(spotifyWidgetListQuerySchema, '?accountId=x&isActive=true'))).data).toEqual([
            { ...widget, ...owner, accountName: 'listener', updatedAt: createdAt },
        ])
        expect(calls.map(({ path }) => path)).toEqual([
            '/api/spotify/admin/accounts?isActive=false&page=1',
            '/api/spotify/admin/keys?accountId=1&page=1',
            '/api/spotify/admin/widget-tokens?page=1&isActive=true',
        ])
    })

    test('본인 목록은 배열이다', async () => {
        stubHub(({ path }) => createDataResponse([readAnswer(path)]))

        expect(await getMySpotifyAccounts()).toEqual([account])
        expect(await getMySpotifyKeys()).toEqual([key])
        expect(await getMySpotifyWidgets()).toEqual([widget])
    })
})

describe('Spotify 변경', () => {
    test('바꾼 것만 보내고 비운 이름은 null 이다', async () => {
        const calls = stubHub(() => createDataResponse({ updated: true }))

        await updateMySpotifyAccount({ id: 1, changes: { displayName: null } })
        await updateMySpotifyAccount({ id: 1, changes: { isActive: false } })
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([
            ['PATCH', '/api/spotify/accounts/1', { displayName: null }],
            ['PATCH', '/api/spotify/accounts/1', { isActive: false }],
        ])
    })

    test('위젯은 원하는 값을 보낸다', async () => {
        const calls = stubHub(() => createDataResponse({ id: 3, isActive: false }))

        await activateSpotifyWidget({ id: 3, isActive: false })
        await activateMySpotifyWidget({ id: 3, isActive: false })
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([
            ['PATCH', '/api/spotify/admin/widget-tokens/3', { isActive: false }],
            ['PATCH', '/api/spotify/widget-tokens/3/active', { isActive: false }],
        ])
    })

    test('끊기와 폐기의 주소', async () => {
        const calls = stubHub(({ path }) => createDataResponse(path.includes('/admin/') ? { id: 2 } : { deleted: true }))

        await deleteMySpotifyAccount(1)
        await revokeSpotifyKey(2)
        await revokeMySpotifyKey(2)
        await revokeMySpotifyWidget(3)
        expect(calls.map(({ method, path }) => `${method} ${path}`)).toEqual([
            'DELETE /api/spotify/accounts/1',
            'DELETE /api/spotify/admin/keys/2',
            'DELETE /api/spotify/keys/2',
            'DELETE /api/spotify/widget-tokens/3',
        ])
    })

    test('키와 위젯을 발급한다', async () => {
        const urls = {
            image: 'https://hub.test/api/spotify/playing/t',
            widget: 'https://hub.test/api/spotify/playing/t/widget',
            data: 'https://hub.test/api/spotify/playing/t/data',
        }
        const issuedKey = { key: 'secret', id: 2, name: null, expiresAt: null, createdAt }
        const issuedWidget = { token: 't', id: 3, name: '블로그', createdAt, urls }
        const calls = stubHub(({ path }) => createDataResponse(path.endsWith('/keys') ? issuedKey : issuedWidget))

        expect(await issueSpotifyKey({ spotifyAccountId: 1, expiresInDays: 90 })).toEqual(issuedKey)
        expect(await issueSpotifyWidget({ spotifyAccountId: 1, name: '블로그' })).toEqual(issuedWidget)
        expect(calls.map(({ body }) => body)).toEqual([
            { spotifyAccountId: 1, expiresInDays: 90 },
            { spotifyAccountId: 1, name: '블로그' },
        ])
    })
})

test('지금 듣는 곡은 계정을 정해 읽고 http 가 아닌 주소는 버린다', async () => {
    const track = { name: '곡', artist: '가수', album: '앨범', albumArt: null, durationMs: 1000, progressMs: null }
    const calls = stubHub(() =>
        createDataResponse({ isPlaying: false, track: { ...track, externalUrl: 'javascript:alert(1)' }, lastPlayedAt: createdAt }),
    )

    expect(await getNowPlaying(1)).toEqual({ isPlaying: false, track: { ...track, externalUrl: null }, lastPlayedAt: createdAt })
    expect(calls[0]?.path).toBe('/api/spotify/now-playing?accountId=1')
})
