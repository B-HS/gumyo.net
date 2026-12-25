import { afterAll, expect, test } from 'bun:test'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { sql } from 'drizzle-orm'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { migrateIidxDb } = await import('@scripts/iidx-rank/migrate')
const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')

const MIGRATION_COUNT = 6
const SCRIPT_PATH = Bun.resolveSync('@scripts/iidx-rank/migrate', import.meta.dir)

const { db, close } = await createTestDb()
const directory = mkdtempSync(join(tmpdir(), 'iidx-rank-migrate-'))

afterAll(() => {
    close()
    rmSync(directory, { recursive: true, force: true })
})

const countMigrations = async () => (await db.run(sql`select count(*) as count from __drizzle_migrations`)).rows[0]?.count

test('빈 DB 에 모두 실행하고 다시 부르면 실행하지 않는다', async () => {
    expect(await countMigrations()).toBe(MIGRATION_COUNT)
    await migrateIidxDb(db)
    expect(await countMigrations()).toBe(MIGRATION_COUNT)
})

test.each<Record<string, string>>([{}, { NODE_ENV: 'production' }])('DB 주소 없이 %p 로 실행하면 실패하고 파일을 만들지 않는다', (env) => {
    const { exitCode, stderr } = Bun.spawnSync([process.execPath, '--no-env-file', SCRIPT_PATH], { cwd: directory, env })

    expect(exitCode).not.toBe(0)
    expect(stderr.toString()).toContain('IIDX_DATABASE_URL')
    expect(readdirSync(directory)).toEqual([])
})
