import 'server-only'
import { type Env, getEnv } from '@shared/trip/server/env'
import { isAiEncryptionKeyValid } from '@shared/trip/server/is-ai-encryption-key-valid'

export const getAiCapabilities = ({ APP_ENCRYPTION_KEY }: Pick<Env, 'APP_ENCRYPTION_KEY'>) => ({ ai: isAiEncryptionKeyValid(APP_ENCRYPTION_KEY) })

/** Tells whether the AI screens and routes are open. Settings that cannot be read count as closed. */
export const isAiCapabilityEnabled = () => {
    try {
        return getAiCapabilities(getEnv()).ai
    } catch {
        return false
    }
}
