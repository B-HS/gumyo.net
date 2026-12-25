import { beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const CONFIG = {
    R2_ACCOUNT_ID: 'account',
    R2_ACCESS_KEY_ID: 'key-id',
    R2_SECRET_ACCESS_KEY: 'secret',
    R2_BUCKET: 'files',
    R2_PUBLIC_BASE_URL: 'https://files.example.test//',
}

const getEnv = mock((): Partial<typeof CONFIG> => CONFIG)
void mock.module('@shared/trip/server/env', () => ({ getEnv }))

const { getTripStorage, isStorageConfigured, toPublicUrl } = await import('@shared/trip/server/storage')

beforeEach(() => {
    getEnv.mockReturnValue(CONFIG)
})

test.each(Object.keys(CONFIG))('%s 이 없으면 업로드를 끈다', (name) => {
    getEnv.mockReturnValue({ ...CONFIG, [name]: undefined })

    expect([isStorageConfigured(), getTripStorage()]).toEqual([false, null])
    expect(() => toPublicUrl('a.png')).toThrow(expect.objectContaining({ code: 'UPLOAD_NOT_CONFIGURED', status: 503 }))
})

test('버킷의 주소로 시간 제한을 걸어 보내고 연결은 한 번만 만든다', async () => {
    const sendRequest = spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }))
    const startTimer = spyOn(globalThis, 'setTimeout')
    await getTripStorage()?.delete('booking/a.png')

    expect(new Request(...(sendRequest.mock.calls[0] ?? [''])).url).toBe('https://account.r2.cloudflarestorage.com/files/booking/a.png')
    expect(startTimer.mock.calls.map(([, delay]) => delay)).toContain(10_000)
    expect(isStorageConfigured()).toBe(true)
    expect(getTripStorage()).toBe(getTripStorage())
})

test('공개 주소 끝의 빗금을 정리한다', () => {
    expect(toPublicUrl('booking/a.png')).toBe('https://files.example.test/booking/a.png')
})
