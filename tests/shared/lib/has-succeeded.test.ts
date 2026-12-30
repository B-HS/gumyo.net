import { expect, test } from 'bun:test'
import { hasSucceeded } from '@shared/lib/has-succeeded'

test('요청이 됐는지만 알려 준다', async () => {
    expect(await hasSucceeded(Promise.resolve(false))).toBe(true)
    expect(await hasSucceeded(Promise.reject(new Error('실패')))).toBe(false)
})
