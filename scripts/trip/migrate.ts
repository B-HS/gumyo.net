import { join } from 'node:path'
import { drizzle } from 'drizzle-orm/mysql2'
import { migrate } from 'drizzle-orm/mysql2/migrator'
import mysql from 'mysql2'
import { MIGRATIONS_TABLE } from '@shared/trip/server/db/table'
import { getDatabaseEnv } from '@shared/trip/server/env'

const MIGRATIONS_FOLDER = join(import.meta.dir, '../../drizzle/trip')

const describeError = (error: unknown) => {
    if (!(error instanceof Error)) return String(error)
    const cause = error.cause instanceof Error ? ` (cause: ${error.cause.message})` : ''
    return `${error.message}${cause}`
}

const migrateTripDb = async () => {
    const connection = mysql.createConnection({ uri: getDatabaseEnv().DATABASE_URL, multipleStatements: true })
    try {
        await migrate(drizzle({ client: connection, logger: false }), { migrationsFolder: MIGRATIONS_FOLDER, migrationsTable: MIGRATIONS_TABLE })
        process.stdout.write('migrations applied\n')
    } catch (error) {
        process.stderr.write(`migration failed: ${describeError(error)}\n`)
        process.exitCode = 1
    } finally {
        connection.destroy()
    }
}

if (import.meta.main) await migrateTripDb()
