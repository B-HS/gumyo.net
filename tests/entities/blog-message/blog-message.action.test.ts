import { describe, expect, test } from 'bun:test'
import { LOGIN_COOKIE, setUpFakeHub, TIMESTAMP } from '@tests/support/fake-hub'

const { adminDeleteMessageAction, adminRestoreMessageAction, createMessageAction, deleteMessageAction } =
    await import('@entities/blog-message/blog-message.action')

const hub = setUpFakeHub()

const MESSAGE_ID = '3f2b8c1e-5a47-4d9e-9b3a-1c2d3e4f5a6b'

describe('로그 쓰기', () => {
    test('앞뒤 공백을 뺀 본문과 이미지를 보내고 logs 태그를 비운다', async () => {
        hub.answer({ id: MESSAGE_ID })

        expect(await createMessageAction({ body: ' 첫 로그\n', imageIds: [MESSAGE_ID] })).toEqual({ success: true, data: { id: MESSAGE_ID } })
        expect(hub.requests[0]).toMatchObject({
            method: 'POST',
            url: '/api/blog/messages',
            body: { body: '첫 로그', imageIds: [MESSAGE_ID] },
            cookie: LOGIN_COOKIE,
        })
        expect(hub.readExpiredTags()).toEqual(['logs'])
    })

    test('다시 보내도 하나만 만들도록 고른 번호를 싣고 형식이 틀리면 보내지 않는다', async () => {
        hub.answer({ id: MESSAGE_ID })
        const input = { body: '첫 로그', imageIds: [], id: MESSAGE_ID }

        expect(await createMessageAction(input)).toMatchObject({ success: true })
        expect(await createMessageAction({ ...input, id: 'log-1' })).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
        expect(hub.requests.map(({ body }) => body)).toEqual([input])
    })

    test('본문은 10000자까지 받는다', async () => {
        hub.answer({ id: MESSAGE_ID })

        expect(await createMessageAction({ body: 'a'.repeat(10_000), imageIds: [] })).toMatchObject({ success: true })
    })

    test.each([
        ['10001자인', { body: 'a'.repeat(10_001), imageIds: [] }],
        ['공백뿐인', { body: ' \n ', imageIds: [MESSAGE_ID] }],
        ['이미지 번호가 틀린', { body: '첫 로그', imageIds: ['image-1'] }],
    ])('%s 로그는 보내지 않는다', async (_name, input) => {
        expect(await createMessageAction(input)).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR', status: 400 } })
        expect(hub.requests).toEqual([])
        expect(hub.readExpiredTags()).toEqual([])
    })
})

describe('로그 삭제와 되돌리기', () => {
    test.each([
        { action: deleteMessageAction, method: 'DELETE', url: `/api/blog/messages/${MESSAGE_ID}`, data: { success: true, id: MESSAGE_ID } },
        {
            action: adminDeleteMessageAction,
            method: 'DELETE',
            url: `/api/blog/admin/messages/${MESSAGE_ID}`,
            data: { id: MESSAGE_ID, deletedAt: TIMESTAMP },
        },
        {
            action: adminRestoreMessageAction,
            method: 'POST',
            url: `/api/blog/admin/messages/${MESSAGE_ID}/restore`,
            data: { id: MESSAGE_ID, deletedAt: null },
        },
    ])('$method $url 뒤에 logs 태그를 비운다', async ({ action, method, url, data }) => {
        hub.answer(data)

        expect(await action(MESSAGE_ID)).toMatchObject({ success: true, data })
        expect(hub.requests).toMatchObject([{ method, url }])
        expect(hub.readExpiredTags()).toEqual(['logs'])
    })

    test('번호의 형식이 틀리거나 이미 지운 로그면 태그를 비우지 않는다', async () => {
        expect(await deleteMessageAction('1')).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
        expect(hub.requests).toEqual([])

        hub.reject('NOT_FOUND', 404)
        expect(await adminDeleteMessageAction(MESSAGE_ID)).toMatchObject({ success: false, error: { code: 'NOT_FOUND', status: 404 } })
        expect(hub.readExpiredTags()).toEqual([])
    })
})
