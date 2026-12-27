import { afterEach, describe, expect, mock, test } from 'bun:test'
import { getMetricsDevices, getMetricsTokens, issueMetricsToken, revokeMetricsToken } from '@entities/gumyo/metrics-token/metrics-token.api'
import { getMetricsTokenState } from '@entities/gumyo/metrics-token/metrics-token.schema'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const token = {
    id: 3,
    alias: 'demo',
    scope: 'client',
    dailyLimit: 20_000,
    expiresAt: null,
    lastUsedAt: null,
    revokedAt: null,
    createdAt: '2026-12-25T00:30:00.000Z',
}

const device = {
    deviceId: 'mac',
    tokenId: 3,
    tokenAlias: 'demo',
    hostname: 'studio',
    os: 'macOS',
    arch: 'arm64',
    agentVersion: '1.2.0',
    firstSeenAt: '2026-12-25T00:30:00.000Z',
    lastSeenAt: '2026-12-26T00:30:00.000Z',
}

afterEach(() => mock.restore())

describe('수집 토큰', () => {
    test('토큰과 기기를 배열로 읽는다', async () => {
        const calls = stubHub(({ path }) => createDataResponse(path.endsWith('/tokens') ? [token] : [{ ...device, online: true }]))

        expect(await getMetricsTokens()).toMatchObject([token])
        expect(await getMetricsDevices()).toEqual([{ ...device, isOnline: true }])
        expect(calls.map(({ path }) => path)).toEqual(['/api/metrics/tokens', '/api/metrics/devices'])
    })

    test('설정되지 않은 것만 null 이고 다른 실패는 던진다', async () => {
        stubHub(() => createErrorResponse(503, 'SERVICE_NOT_CONFIGURED', 'missing'))
        expect(await getMetricsTokens()).toBeNull()

        stubHub(() => createErrorResponse(500, 'INTERNAL_ERROR', 'failed'))
        await expect(getMetricsTokens()).rejects.toMatchObject({ status: 500 })
    })

    test('발급은 비운 값을 보내지 않고, 폐기는 번호로 보낸다', async () => {
        const calls = stubHub(({ method }) => createDataResponse(method === 'POST' ? { id: 4, token: 'sample_not_a_real_value' } : { revoked: true }))

        await issueMetricsToken({ alias: 'demo', scope: 'admin' })
        await revokeMetricsToken(4)
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([
            ['POST', '/api/metrics/tokens', { alias: 'demo', scope: 'admin' }],
            ['DELETE', '/api/metrics/tokens/4', undefined],
        ])
    })

    test('폐기가 만료보다 먼저이고, 만료 시각까지는 유효하다', () => {
        const expiresAt = '2026-12-25T00:00:00.000Z'
        const end = Date.parse(expiresAt)

        expect(getMetricsTokenState({ revokedAt: expiresAt, expiresAt }, end + 1)).toBe('revoked')
        expect(getMetricsTokenState({ revokedAt: null, expiresAt }, end + 1)).toBe('expired')
        expect(getMetricsTokenState({ revokedAt: null, expiresAt }, end)).toBe('active')
        expect(getMetricsTokenState({ revokedAt: null, expiresAt: null }, end)).toBe('active')
    })
})
