import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { migrateIidxDb } from '@scripts/iidx-rank/migrate'
import { createIidxDb } from '@shared/iidx-rank/server/db/get-db'

/** Creates a migrated database in its own temporary file. Import this file after `withoutDom()` and call `close` in `afterAll`. */
export const createTestDb = async () => {
    const directory = mkdtempSync(join(tmpdir(), 'iidx-rank-db-'))
    const url = `file:${join(directory, 'test.db')}`
    const db = createIidxDb({ url })
    await migrateIidxDb(db)

    const close = () => {
        db.$client.close()
        rmSync(directory, { recursive: true, force: true })
    }

    return { db, url, close }
}
