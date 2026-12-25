import { join } from 'node:path'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { getDb, type IidxDb } from '@shared/iidx-rank/server/db/get-db'

const MIGRATIONS_FOLDER = join(import.meta.dir, '../../drizzle/iidx-rank')

export const migrateIidxDb = (db: IidxDb) => migrate(db, { migrationsFolder: MIGRATIONS_FOLDER })

if (import.meta.main) {
    const db = getDb()
    try {
        await migrateIidxDb(db)
    } finally {
        db.$client.close()
    }
}
