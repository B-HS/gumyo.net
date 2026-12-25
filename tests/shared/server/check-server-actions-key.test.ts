import { afterEach, beforeEach, expect, test } from 'bun:test'
import { checkServerActionsKey } from '@shared/server/check-server-actions-key'

const KEY = 'c2VydmVyLWFjdGlvbnMta2V5'
const FINGERPRINT = new Bun.CryptoHasher('sha256').update(KEY).digest('hex').slice(0, 12)
const NAMES = ['NEXT_SERVER_ACTIONS_ENCRYPTION_KEY', 'SERVER_ACTIONS_FINGERPRINT'] as const

const originalValues = NAMES.map((name) => process.env[name])

const setEnv = (values: readonly (string | undefined)[]) =>
    NAMES.forEach((name, index) => {
        const value = values[index]
        if (value === undefined) delete process.env[name]
        else process.env[name] = value
    })

beforeEach(() => setEnv([]))
afterEach(() => setEnv(originalValues))

test('이미지를 만들 때의 키와 같으면 통과한다', () => {
    setEnv([KEY, FINGERPRINT])

    return expect(checkServerActionsKey()).resolves.toBeUndefined()
})

test.each([
    ['다른 키', 'b3RoZXIta2V5'],
    ['없는 키', undefined],
])('%s 로 띄우면 실패하고 키를 문구에 넣지 않는다', async (_, key) => {
    setEnv([key, FINGERPRINT])

    const error = await checkServerActionsKey().catch((reason: unknown) => reason)

    expect(error).toBeInstanceOf(Error)
    expect(String(error)).toContain(FINGERPRINT)
    if (key !== undefined) expect(String(error)).not.toContain(key)
})

test.each([[undefined], ['']])('지문이 %p 이면 검사하지 않는다', (fingerprint) => {
    setEnv([KEY, fingerprint])

    return expect(checkServerActionsKey()).resolves.toBeUndefined()
})
