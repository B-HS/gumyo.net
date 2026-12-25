import { afterAll, expect, test } from 'bun:test'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { USER_ROLE } from '@shared/constants/auth'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { seedAdmins } = await import('@scripts/iidx-rank/seed-admins')
const { user } = await import('@shared/iidx-rank/server/db/auth-schema')
const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')

const SCRIPT_PATH = Bun.resolveSync('@scripts/iidx-rank/seed-admins', import.meta.dir)
const CREATED_AT = new Date('2026-12-25T00:00:00Z')

const { db, close } = await createTestDb()
const directory = mkdtempSync(join(tmpdir(), 'iidx-rank-seed-'))

afterAll(() => {
    close()
    rmSync(directory, { recursive: true, force: true })
})

const readRoles = async () => Object.fromEntries((await db.select().from(user)).map(({ id, role }) => [id, role]))

test('목록에 있고 메일이 확인된 계정만 관리자로 바꾸고 바꾼 수와 건너뛴 수를 돌려준다', async () => {
    const accounts = [
        { id: 'listed', emailVerified: true },
        { id: 'unverified', emailVerified: false },
        { id: 'appointed', emailVerified: false, role: USER_ROLE.ADMIN },
        { id: 'other', emailVerified: true },
    ]
    await db.insert(user).values(
        accounts.map((values) => ({
            ...values,
            name: values.id,
            email: `${values.id}@example.com`,
            createdAt: CREATED_AT,
            updatedAt: CREATED_AT,
        })),
    )
    const emails = ['listed', 'unverified', 'appointed', 'missing'].map((id) => `${id}@example.com`)

    expect(await seedAdmins(db, [])).toEqual({ promotedCount: 0, unverifiedCount: 0 })
    expect(await readRoles()).toEqual({ listed: 'user', unverified: 'user', appointed: 'admin', other: 'user' })
    expect(await seedAdmins(db, emails)).toEqual({ promotedCount: 1, unverifiedCount: 1 })
    expect(await readRoles()).toEqual({ listed: 'admin', unverified: 'user', appointed: 'admin', other: 'user' })
    expect(await seedAdmins(db, emails)).toEqual({ promotedCount: 0, unverifiedCount: 1 })
})

test('환경변수 없이 실행하면 실패하고 DB 파일을 만들지 않는다', () => {
    const { exitCode, stderr } = Bun.spawnSync([process.execPath, '--no-env-file', SCRIPT_PATH], { cwd: directory, env: {} })

    expect(exitCode).not.toBe(0)
    expect(stderr.toString()).toContain('IIDX_BETTER_AUTH_URL')
    expect(readdirSync(directory)).toEqual([])
})
