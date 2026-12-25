import { expect, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

const HOST = 'trip.localhost:3000'

const readHost = () => new Request('http://localhost:3000/', { headers: { Host: HOST } }).headers.get('host')

test('등록을 풀면 Request 가 Host 머리글을 유지한다', async () => {
    expect(readHost()).toBeNull()

    await withoutDom()

    expect(readHost()).toBe(HOST)
    expect(typeof document).toBe('undefined')
})
