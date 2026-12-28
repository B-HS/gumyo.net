import { afterEach, describe, expect, mock, test } from 'bun:test'
import {
    getApiTokens,
    getMyApiTokenChoices,
    getMyApiTokens,
    issueMyApiToken,
    revokeApiToken,
    revokeMyApiToken,
} from '@entities/gumyo/api-token/api-token.api'
import { apiTokenListQuerySchema } from '@entities/gumyo/api-token/api-token.schema'
import type { HubRequest } from '@shared/api/client-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const token = {
    id: 3,
    name: null,
    last4: null,
    permissions: ['own:calendar:read'],
    expiresAt: null,
    lastUsedAt: null,
    createdAt: '2026-12-25T00:30:00.000Z',
}
const owned = { ...token, userId: 'u1', userEmail: 'user@example.com', perMinute: 60 }
const pagination = { page: 2, limit: 20, total: 21, totalPages: 2 }

afterEach(() => mock.restore())

describe('API 토큰', () => {
    test('관리자 목록은 주소의 조건으로 읽고 틀린 조건은 버린다', async () => {
        const calls = stubHub(() => Response.json({ success: true, data: [owned], pagination }))
        const query = parseListQuery(apiTokenListQuerySchema, '?q=user&state=expired&page=2&userId=')

        expect(await getApiTokens(query)).toEqual({ data: [owned], pagination })
        expect(calls[0]?.path).toBe('/api/admin/api-tokens?q=user&state=expired&page=2')
        expect(parseListQuery(apiTokenListQuerySchema, '?state=gone').state).toBeUndefined()
    })

    test('서버에서는 넘겨받은 요청 함수로 읽는다', async () => {
        const calls = stubHub(() => createDataResponse([]))
        const request: HubRequest = async (_path, schema) => schema.parse({ success: true, data: [token] })

        expect(await getMyApiTokens(request)).toEqual([token])
        expect(calls).toEqual([])
    })

    test('관리자와 본인의 폐기는 주소가 다르다', async () => {
        const calls = stubHub(({ path }) => createDataResponse(path.includes('/admin/') ? { id: 3 } : { deleted: true }))

        await revokeApiToken(3)
        await revokeMyApiToken(3)
        expect(calls.map(({ method, path }) => [method, path])).toEqual([
            ['DELETE', '/api/admin/api-tokens/3'],
            ['DELETE', '/api/auth/token/3'],
        ])
    })

    test('고를 수 있는 권한을 읽고, 고른 것으로 발급한다', async () => {
        const choices = {
            permissions: [
                {
                    name: 'own:calendar:read',
                    reach: 'own',
                    resource: 'calendar',
                    action: 'read',
                    endpoints: [{ method: 'GET', path: '/api/calendar/groups' }],
                },
            ],
            perMinute: null,
        }
        const issued = {
            id: 3,
            name: null,
            last4: 'alue',
            permissions: ['own:calendar:read'],
            expiresAt: token.createdAt,
            createdAt: token.createdAt,
            token: 'sample_not_a_real_value',
        }
        const calls = stubHub(({ method }) => createDataResponse(method === 'POST' ? issued : choices))
        const input = { expiresInDays: 30, permissions: ['own:calendar:read'] }

        expect(await getMyApiTokenChoices()).toEqual({ ...choices, permissions: [{ ...choices.permissions[0], reach: 'own' as const }] })
        expect(await issueMyApiToken(input)).toEqual(issued)
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([
            ['GET', '/api/auth/token/permissions', undefined],
            ['POST', '/api/auth/token', input],
        ])
    })

    test('없는 토큰의 폐기는 실패다', async () => {
        stubHub(() => createErrorResponse(404, 'NOT_FOUND', 'missing'))

        await expect(revokeMyApiToken(3)).rejects.toMatchObject({ status: 404 })
    })
})
