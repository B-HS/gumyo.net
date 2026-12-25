const IIDX_ENV_PREFIX = 'IIDX_'

export const FIXED_ENV = {
    IIDX_BETTER_AUTH_URL: 'http://iidx-rank.localhost:31099',
    IIDX_BETTER_AUTH_SECRET: 'test-secret-'.repeat(4),
    IIDX_CRON_SECRET: 'test-cron-secret-'.repeat(3),
    IIDX_EXTENSION_ORIGINS: `chrome-extension://${'a'.repeat(32)}`,
}

/** Replaces every variable of the site with test values. Call it before importing a file that reads them, because the first read is kept. */
export const setFixedEnv = (overrides: Record<string, string> = {}) => {
    Object.keys(process.env)
        .filter((name) => name.startsWith(IIDX_ENV_PREFIX))
        .forEach((name) => delete process.env[name])
    Object.assign(process.env, FIXED_ENV, overrides)
}
