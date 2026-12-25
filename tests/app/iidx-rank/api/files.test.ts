import { afterAll, beforeEach, expect, spyOn, test } from 'bun:test'
import { createFakeStorage } from '@tests/support/iidx-rank/create-fake-storage'
import { FIXED_ENV, setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const fake = createFakeStorage()
setFixedEnv(fake.env)

const { GET } = await import('@app/sites/iidx-rank/api/files/[...key]/route')

const NAME = '3f2b8c1e-5a47-4d9e-9b3a-1c2d3e4f5a6b'
const KEY = `board/${NAME}.png`
const consoleError = spyOn(console, 'error').mockImplementation(() => {})

const read = (key: string) =>
    GET(new Request(`${FIXED_ENV.IIDX_BETTER_AUTH_URL}/api/files/${key}`), { params: Promise.resolve({ key: key.split('/') }) })
const readFailure = async (response: Response) => {
    const body: { error: { code: string } } = await response.json()
    return [response.status, body.error.code, response.headers.get('cache-control')]
}

beforeEach(() => {
    fake.objects.set(KEY, { body: new TextEncoder().encode('image').buffer, contentType: 'text/html', cacheControl: null })
    fake.state.isDown = false
    consoleError.mockClear()
})
afterAll(() => fake.close())

test('확장자의 형식과 1년 캐시로 파일을 보낸다', async () => {
    const response = await read(KEY)

    expect(response.status).toBe(200)
    expect(Object.fromEntries(response.headers)).toEqual({
        'content-type': 'image/png',
        'cache-control': 'public, max-age=31536000, immutable',
        'x-content-type-options': 'nosniff',
        'content-length': '5',
    })
    expect(await response.text()).toBe('image')
})

test.each([`avatar/${NAME}.png`, `board/${NAME}.avif`, `board/../${NAME}.png`, 'board'])('%s 는 404 이고 저장하지 않는다', async (key) => {
    expect(await readFailure(await read(key))).toEqual([404, 'FILE_NOT_FOUND', 'private, no-store'])
})

test('저장소가 실패하면 503 이고 이유를 기록한다', async () => {
    fake.state.isDown = true
    expect(await readFailure(await read(KEY))).toEqual([503, 'FILE_STORAGE_UNAVAILABLE', 'private, no-store'])
    expect(consoleError).toHaveBeenCalledTimes(1)
})
