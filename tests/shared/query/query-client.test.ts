import { expect, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()
const { getQueryClient } = await import('@shared/query/query-client')

test('서버에서는 부를 때마다 새 QueryClient 를 만든다', () => {
    expect(getQueryClient()).not.toBe(getQueryClient())
})

test('서버에서는 재시도 횟수를 정하지 않는다', () => {
    expect(getQueryClient().getDefaultOptions().queries).toEqual({ staleTime: 60_000 })
})
