import { migrate } from 'drizzle-orm/libsql/migrator'
import { createLuckDb } from '@shared/luck/server/db/get-db'

const MIGRATIONS_FOLDER = 'drizzle/luck'

export const createTestDb = async () => {
    const db = createLuckDb({ url: 'file::memory:' })
    await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER })
    return db
}
