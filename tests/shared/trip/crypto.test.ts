import { expect, test } from 'bun:test'
import { decryptSecret, encryptSecret } from '@shared/trip/server/crypto'

const SECRET = 'sk-local-옮기기-1234'
const SECRET_FROM_OLD_APP = {
    ciphertext: '+N04mzyB4ldKtl+j9mJNOzMBduIUnYM=',
    iv: '1qW9MnlCi6ERyxSA',
    tag: 'TWNDMwuwFCbeX2eFIhYszw==',
}

Object.assign(process.env, {
    TRIP_BETTER_AUTH_SECRET: 'secret',
    TRIP_BETTER_AUTH_URL: 'https://trip.test',
    TRIP_APP_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString('base64'),
})

test('옛 앱이 암호화한 값을 푼다', () => {
    expect(decryptSecret(SECRET_FROM_OLD_APP)).toBe(SECRET)
})

test('암호화한 값을 다시 풀고 끝 네 글자만 따로 남긴다', () => {
    const encrypted = encryptSecret(SECRET)

    expect(decryptSecret(encrypted)).toBe(SECRET)
    expect(encrypted.hint).toBe('1234')
    expect(encrypted.iv).not.toBe(encryptSecret(SECRET).iv)
})

test('바뀐 값은 풀지 않는다', () => {
    expect(() => decryptSecret({ ...SECRET_FROM_OLD_APP, tag: Buffer.alloc(16).toString('base64') })).toThrow()
})
