import { defineConfig } from 'drizzle-kit'
import { getDatabaseEnv } from '../../src/shared/iidx-rank/server/env'

const { DATABASE_URL, TURSO_AUTH_TOKEN } = getDatabaseEnv()
const databaseConfiguration = DATABASE_URL.startsWith('libsql://')
    ? { dialect: 'turso' as const, dbCredentials: { url: DATABASE_URL, authToken: TURSO_AUTH_TOKEN } }
    : { dialect: 'sqlite' as const, dbCredentials: { url: DATABASE_URL } }

export default defineConfig({
    ...databaseConfiguration,
    out: './drizzle/iidx-rank',
    schema: './src/shared/iidx-rank/server/db/*-schema.ts',
})
