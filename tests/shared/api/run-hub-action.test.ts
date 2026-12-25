import { describe, expect, spyOn, test } from 'bun:test'
import { z } from 'zod'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { LOGIN_COOKIE, setUpFakeHub, VISITOR_ADDRESS } from '@tests/support/fake-hub'

const { runHubAction } = await import('@shared/api/run-hub-action')

const hub = setUpFakeHub()

const updateCategory = (input: unknown) =>
    runHubAction({
        input,
        inputSchema: z.object({ id: z.number(), name: z.string().trim().min(1, '이름을 입력하세요') }),
        request: ({ id, name }) => ({ path: `/api/blog/categories/${id}`, method: 'PATCH', body: { name } }),
        responseSchema: createApiDataSchema(z.object({ id: z.number() })),
        invalidate: ({ id }, data) => ['categories', `category-${id}`, `result-${data.id}`],
    })

describe('runHubAction', () => {
    test('검사한 입력을 보내고 hub 가 답한 뒤 태그를 비운다', async () => {
        hub.answer({ id: 7 })

        expect(await updateCategory({ id: 3, name: ' 개발 ', role: 'admin' })).toEqual({ success: true, data: { id: 7 } })
        expect(hub.requests).toEqual([
            { method: 'PATCH', url: '/api/blog/categories/3', body: { name: '개발' }, cookie: LOGIN_COOKIE, visitor: VISITOR_ADDRESS },
        ])
        expect(hub.readExpiredTags()).toEqual(['categories', 'category-3', 'result-7'])
    })

    test('입력이 틀리면 hub 를 부르지 않는다', async () => {
        expect(await updateCategory({ id: 3, name: ' ' })).toMatchObject({
            success: false,
            error: { code: 'VALIDATION_ERROR', message: '이름을 입력하세요', status: 400 },
        })
        expect(hub.requests).toEqual([])
        expect(hub.readExpiredTags()).toEqual([])
    })

    test('hub 가 거절하면 코드와 문구를 돌려주고 태그를 비우지 않는다', async () => {
        hub.reject('BLOG_CATEGORY_NOT_FOUND', 404)

        expect(await updateCategory({ id: 3, name: '개발' })).toMatchObject({
            success: false,
            error: { code: 'BLOG_CATEGORY_NOT_FOUND', message: '거절', status: 404 },
        })
        expect(hub.readExpiredTags()).toEqual([])
    })

    test('hub 의 응답이 계약과 다르면 입력 오류가 아니라 INVALID_RESPONSE 다', async () => {
        const consoleError = spyOn(console, 'error').mockImplementation(() => {})
        hub.answer({ id: '7' })

        expect(await updateCategory({ id: 3, name: '개발' })).toMatchObject({ success: false, error: { code: 'INVALID_RESPONSE', status: 500 } })
        expect(hub.readExpiredTags()).toEqual([])
        consoleError.mockRestore()
    })

    test('hub 와 연결이 끊기면 NETWORK 다', async () => {
        hub.disconnect()

        expect(await updateCategory({ id: 3, name: '개발' })).toMatchObject({ success: false, error: { code: 'NETWORK', status: 0 } })
        expect(hub.readExpiredTags()).toEqual([])
    })
})
