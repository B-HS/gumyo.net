import { defineConfig } from 'drizzle-kit'
import { MIGRATIONS_TABLE, TABLE_PREFIX } from '../../src/shared/trip/server/db/table'

export default defineConfig({
    dialect: 'mysql',
    schema: './src/shared/trip/server/db/schema/*.ts',
    out: './drizzle/trip',
    tablesFilter: [`${TABLE_PREFIX}*`],
    migrations: { prefix: 'timestamp', table: MIGRATIONS_TABLE },
    strict: true,
    verbose: true,
})
