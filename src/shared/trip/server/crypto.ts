import 'server-only'
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { ApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { getEnv } from '@shared/trip/server/env'
import { isAiEncryptionKeyValid } from '@shared/trip/server/is-ai-encryption-key-valid'

const ALGORITHM = 'aes-256-gcm'
const IV_BYTES = 12
const HINT_LENGTH = 4

export type EncryptedSecret = { ciphertext: string; iv: string; tag: string; hint: string }

const getEncryptionKey = () => {
    const { APP_ENCRYPTION_KEY } = getEnv()
    if (!isAiEncryptionKeyValid(APP_ENCRYPTION_KEY)) {
        throw new ApiError('AI_NOT_CONFIGURED', undefined, { status: HTTP_STATUS.SERVICE_UNAVAILABLE })
    }
    return Buffer.from(APP_ENCRYPTION_KEY, 'base64')
}

export const encryptSecret = (secret: string): EncryptedSecret => {
    if (secret.trim() === '') throw new ApiError('VALIDATION_ERROR')
    const iv = randomBytes(IV_BYTES)
    const cipher = createCipheriv(ALGORITHM, getEncryptionKey(), iv)
    const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()])
    return {
        ciphertext: ciphertext.toString('base64'),
        iv: iv.toString('base64'),
        tag: cipher.getAuthTag().toString('base64'),
        hint: secret.slice(-HINT_LENGTH),
    }
}

export const decryptSecret = ({ ciphertext, iv, tag }: Pick<EncryptedSecret, 'ciphertext' | 'iv' | 'tag'>) => {
    const decipher = createDecipheriv(ALGORITHM, getEncryptionKey(), Buffer.from(iv, 'base64'))
    decipher.setAuthTag(Buffer.from(tag, 'base64'))
    return Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64')), decipher.final()]).toString('utf8')
}
