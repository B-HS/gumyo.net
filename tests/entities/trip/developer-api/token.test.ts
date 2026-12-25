import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { API_TOKEN_PREFIX } from '@shared/trip/constants/developer-api'
import type { developerApiToken } from '@shared/trip/server/db/schema/developer-api'

type TokenRow = typeof developerApiToken.$inferSelect & { user: { banned: boolean } }

const findFirst = mock(async (): Promise<TokenRow | undefined> => undefined)
void mock.module('@shared/trip/server/db/client', () => ({
    getDb: () => ({ query: { developerApiToken: { findFirst } }, update: () => ({ set: () => ({ where: async () => undefined }) }) }),
}))

const {
    assertDeveloperApiScope,
    compareApiTokenHash,
    createApiTokenValue,
    hashApiToken,
    issueDeveloperApiToken,
    requireDeveloperApiRequest,
    tokenMetadata,
} = await import('@entities/trip/developer-api/token')

const TOKEN = createApiTokenValue()
const ROW: TokenRow = {
    id: 'token-1',
    userId: 'user-1',
    tokenHash: hashApiToken(TOKEN),
    ...tokenMetadata(TOKEN),
    label: 'CI',
    scopes: ['trips:read'],
    expiresAt: null,
    lastUsedAt: null,
    revokedAt: null,
    createdAt: new Date(),
    user: { banned: false },
}

const createRequest = (authorization?: string) =>
    new Request('https://trip.test/api/v1/token', { headers: authorization === undefined ? {} : { authorization } })

beforeEach(() => {
    findFirst.mockReset()
    findFirst.mockResolvedValue(ROW)
})

describe('토큰 값', () => {
    test('추측할 수 없는 길이로 만들고 앞부분과 끝 네 자리만 보인다', () => {
        expect(API_TOKEN_PREFIX).toBe('trip_pat_')
        expect(TOKEN.startsWith(API_TOKEN_PREFIX)).toBe(true)
        expect(TOKEN.length).toBeGreaterThan(45)
        expect(tokenMetadata(TOKEN)).toEqual({ tokenPrefix: TOKEN.slice(0, API_TOKEN_PREFIX.length + 8), tokenLast4: TOKEN.slice(-4) })
    })

    test('정확히 같은 토큰만 해시가 맞는다', () => {
        const digest = hashApiToken(TOKEN)
        expect(compareApiTokenHash(TOKEN, digest)).toBe(true)
        expect(compareApiTokenHash(`${TOKEN}x`, digest)).toBe(false)
        expect(compareApiTokenHash(TOKEN, digest.slice(0, -2))).toBe(false)
    })
})

describe('토큰 확인', () => {
    test.each(['Bearer', 'bearer'])('%s 뒤의 토큰으로 주인과 권한을 찾는다', async (scheme) => {
        const auth = await requireDeveloperApiRequest(createRequest(`${scheme} ${TOKEN}`))

        expect([auth.tokenId, auth.userId, auth.scopes]).toEqual(['token-1', 'user-1', ['trips:read']])
        expect(() => assertDeveloperApiScope(auth, 'trips:read')).not.toThrow()
        expect(() => assertDeveloperApiScope(auth, 'trips:write')).toThrow(expect.objectContaining({ code: 'FORBIDDEN', status: 403 }))
    })

    test.each([undefined, TOKEN, `Basic ${TOKEN}`, `Bearer ${TOKEN} x`, 'Bearer other_token'])(
        '%s 는 DB 를 보지 않고 거절한다',
        async (authorization) => {
            await expect(requireDeveloperApiRequest(createRequest(authorization))).rejects.toMatchObject({ code: 'UNAUTHORIZED', status: 401 })
            expect(findFirst).not.toHaveBeenCalled()
        },
    )

    test.each([
        ['없는', undefined],
        ['폐기한', { ...ROW, revokedAt: new Date() }],
        ['기한이 지난', { ...ROW, expiresAt: new Date(Date.now() - 1) }],
        ['해시가 다른', { ...ROW, tokenHash: hashApiToken('other') }],
    ])('%s 토큰은 거절한다', async (_name, row) => {
        findFirst.mockResolvedValue(row)
        await expect(requireDeveloperApiRequest(createRequest(`Bearer ${TOKEN}`))).rejects.toMatchObject({ code: 'UNAUTHORIZED' })
    })

    test('주인이 정지된 동안만 거절하고 풀리면 같은 토큰을 다시 받는다', async () => {
        findFirst.mockResolvedValue({ ...ROW, user: { banned: true } })
        await expect(requireDeveloperApiRequest(createRequest(`Bearer ${TOKEN}`))).rejects.toMatchObject({ code: 'UNAUTHORIZED', status: 401 })

        findFirst.mockResolvedValue(ROW)
        await expect(requireDeveloperApiRequest(createRequest(`Bearer ${TOKEN}`))).resolves.toMatchObject({ userId: 'user-1' })
    })
})

test.each([
    ['빈 이름', { label: ' ', scopes: ['trips:read'] }, 'error.invalidApiTokenLabel'],
    ['권한 없음', { label: 'CI', scopes: [] }, 'error.invalidApiTokenScopes'],
    ['모르는 권한', { label: 'CI', scopes: ['trips:read', 'admin'] }, 'error.invalidApiTokenScopes'],
    ['지난 기한', { label: 'CI', scopes: ['trips:read'], expiresAt: new Date(0) }, 'error.invalidApiTokenExpiry'],
])('%s 으로는 토큰을 만들지 않는다', async (_name, input, message) => {
    await expect(issueDeveloperApiToken('user-1', input)).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message })
})
