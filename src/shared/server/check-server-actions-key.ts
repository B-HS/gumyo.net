import 'server-only'
import { z } from 'zod'
import { createEnv } from '@shared/server/create-env'

const FINGERPRINT_LENGTH = 12

const getEnvOnStart = () =>
    createEnv('', {
        NEXT_SERVER_ACTIONS_ENCRYPTION_KEY: z.string().default(''),
        SERVER_ACTIONS_FINGERPRINT: z.string().optional(),
    })()

const createFingerprint = async (key: string) => {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))
    return Buffer.from(digest).toString('hex').slice(0, FINGERPRINT_LENGTH)
}

export const checkServerActionsKey = async () => {
    const { NEXT_SERVER_ACTIONS_ENCRYPTION_KEY: key, SERVER_ACTIONS_FINGERPRINT: buildFingerprint } = getEnvOnStart()
    if (buildFingerprint === undefined) return

    const fingerprint = await createFingerprint(key)
    if (fingerprint === buildFingerprint) return

    throw new Error(
        `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY 가 이미지를 만들 때 쓴 키와 다르다. 만들 때의 지문은 ${buildFingerprint}, 지금 받은 키의 지문은 ${fingerprint} 다`,
    )
}
