import { expect, test } from 'bun:test'
import { GET } from '@app/api/health/route'

test('저장하지 않는 200 응답이다', async () => {
    const response = GET()

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(await response.json()).toEqual({ status: 'ok', timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.+Z$/) })
})
