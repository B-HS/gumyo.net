import { expect, mock, test } from 'bun:test'

const headers = mock(async () => new Headers())

mock.module('next/headers', () => ({ headers }))

const { getNonce } = await import('@shared/server/get-nonce')

test('proxy 가 넣은 요청 머리글에서 nonce 를 읽는다', async () => {
    headers.mockResolvedValueOnce(new Headers({ 'x-nonce': 'abc' }))

    expect(await getNonce()).toBe('abc')
})

test('nonce 를 켜지 않은 사이트에서는 값이 없다', async () => {
    expect(await getNonce()).toBeUndefined()
})
