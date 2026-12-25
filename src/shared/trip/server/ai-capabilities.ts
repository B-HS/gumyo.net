import 'server-only'
import { type Env, getEnv } from '@shared/trip/server/env'

const ENCRYPTION_KEY_BYTES = 32

/**
 * Checks the one setting that user-owned AI providers need.
 * The API keys of the providers are stored per user and are not read from the environment.
 */
export const isAiEncryptionKeyValid = (value: string | undefined): value is string =>
    value !== undefined && Buffer.from(value, 'base64').length === ENCRYPTION_KEY_BYTES

export const getAiCapabilities = ({ APP_ENCRYPTION_KEY }: Pick<Env, 'APP_ENCRYPTION_KEY'>) => ({ ai: isAiEncryptionKeyValid(APP_ENCRYPTION_KEY) })

/** Tells whether the AI screens and routes are open. Settings that cannot be read count as closed. */
export const isAiCapabilityEnabled = () => {
    try {
        return getAiCapabilities(getEnv()).ai
    } catch {
        return false
    }
}
