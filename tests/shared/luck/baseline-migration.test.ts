import { expect, test } from 'bun:test'
import { getTableConfig } from 'drizzle-orm/sqlite-core'
import { episodes, lottoResults } from '@shared/luck/server/db/schema'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/luck/create-test-db')

test.each([episodes, lottoResults])('기준 마이그레이션의 열이 스키마와 같다', async (table) => {
    const db = await createTestDb()
    const { name, columns } = getTableConfig(table)
    const { rows } = await db.$client.execute(`PRAGMA table_info(${name})`)

    expect(rows.map((row) => ({ name: row.name, type: row.type, notNull: row.notnull === 1 }))).toEqual(
        columns.map((column) => ({ name: column.name, type: column.getSQLType().toUpperCase(), notNull: column.notNull })),
    )
    db.$client.close()
})
