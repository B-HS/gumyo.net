import { afterEach, describe, expect, mock, test } from 'bun:test'
import { renameSubscription, reorderGroups } from '@entities/gumyo/own-calendar/own-calendar.api'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const subscription = {
    token: 't',
    icsToken: 'i',
    name: '내 달력',
    caldavUrl: 'https://hub.test/caldav/t/',
    icsUrl: 'https://hub.test/api/calendar/i',
    isActive: true,
    lastAccessedAt: null,
    createdAt: '2026-12-25T00:00:00.000Z',
}

afterEach(() => {
    mock.restore()
})

describe('내 달력의 변경', () => {
    test('그룹의 순서를 모두 보낸다', async () => {
        const calls = stubHub(() => createDataResponse({ updated: true }))

        await reorderGroups(['b', 'a'])
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([['PUT', '/api/calendar/groups/order', { groupIds: ['b', 'a'] }]])
    })

    test('구독 이름의 앞뒤 공백을 떼고 보낸다', async () => {
        const calls = stubHub(() => createDataResponse(subscription))

        expect(await renameSubscription(' 내 달력 ')).toMatchObject({ name: '내 달력' })
        expect(calls.map(({ method, path, body }) => [method, path, body])).toEqual([['PATCH', '/api/calendar/subscription', { name: '내 달력' }]])
    })

    test.each(['  ', 'a'.repeat(256)])('hub 가 받지 않는 이름은 보내지 않는다', async (name) => {
        const calls = stubHub(() => createDataResponse(subscription))

        await expect(renameSubscription(name)).rejects.toThrow()
        expect(calls).toEqual([])
    })
})
