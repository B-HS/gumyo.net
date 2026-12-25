import { describe, expect, test } from 'bun:test'
import { getAiCapabilities } from '@shared/trip/server/ai-capabilities'
import { isAiEncryptionKeyValid } from '@shared/trip/server/is-ai-encryption-key-valid'

const VALID_KEY = Buffer.alloc(32, 7).toString('base64')

describe('AI 기능', () => {
    test('암호화 키만 있으면 켜진다. 제공자의 키는 필요 없다', () => {
        expect(getAiCapabilities({ APP_ENCRYPTION_KEY: undefined })).toEqual({ ai: false })
        expect(getAiCapabilities({ APP_ENCRYPTION_KEY: VALID_KEY })).toEqual({ ai: true })
    })

    test('없는 키와 길이가 틀린 키를 거절한다', () => {
        expect(isAiEncryptionKeyValid(undefined)).toBe(false)
        expect(isAiEncryptionKeyValid('not-a-key')).toBe(false)
        expect(isAiEncryptionKeyValid(Buffer.alloc(31, 7).toString('base64'))).toBe(false)
        expect(isAiEncryptionKeyValid(VALID_KEY)).toBe(true)
    })
})
