import { drizzle } from 'drizzle-orm/mysql2'
import mysql, { type Pool } from 'mysql2/promise'
import { schema } from '@shared/trip/server/db/schema'
import { getDatabaseEnv } from '@shared/trip/server/env'

const POOL_CONNECTION_LIMIT = 5

const globalStore: typeof globalThis & { tripDatabasePool?: Pool } = globalThis

const getPool = () => {
    globalStore.tripDatabasePool ??= mysql.createPool({
        uri: getDatabaseEnv().DATABASE_URL,
        connectionLimit: POOL_CONNECTION_LIMIT,
        waitForConnections: true,
        timezone: 'Z',
    })
    return globalStore.tripDatabasePool
}

const createDb = () => drizzle({ client: getPool(), schema, mode: 'default' })

let db: ReturnType<typeof createDb> | null = null

export const getDb = () => {
    db ??= createDb()
    return db
}

export type Database = ReturnType<typeof getDb>
