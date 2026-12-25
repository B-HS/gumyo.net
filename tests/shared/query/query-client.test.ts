import { expect, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

test('서버에서는 부를 때마다 새 QueryClient 를 만든다', async () => {
    await withoutDom()
    const { getQueryClient } = await import('@shared/query/query-client')

    expect(getQueryClient()).not.toBe(getQueryClient())
})
