const ENCRYPTION_KEY_BYTES = 32

/**
 * Checks the one setting that user-owned AI providers need.
 * The API keys of the providers are stored per user and are not read from the environment.
 */
export const isAiEncryptionKeyValid = (value: string | undefined): value is string =>
    value !== undefined && Buffer.from(value, 'base64').length === ENCRYPTION_KEY_BYTES
