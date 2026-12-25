import { defineConfig } from 'drizzle-kit'
import { getLuckEnv } from '../../src/shared/luck/server/env'

const { TURSO_DATABASE_URL, TURSO_AUTH_TOKEN } = getLuckEnv()

export default defineConfig({
    out: './drizzle/luck',
    dialect: 'turso',
    dbCredentials: { url: TURSO_DATABASE_URL, authToken: TURSO_AUTH_TOKEN },
})
