import { expect, test } from 'bun:test'
import { eq } from 'drizzle-orm'
import { episodes } from '@shared/luck/server/db/schema'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { seedEpisodes } = await import('@scripts/luck/seed-episodes')
const { createTestDb } = await import('@tests/support/luck/create-test-db')

const LATEST_EPISODE = 501

test('모든 회차를 넣고, 다시 실행해도 이미 있는 회차를 바꾸지 않는다', async () => {
    const db = await createTestDb()
    await seedEpisodes(db, LATEST_EPISODE)
    await db.update(episodes).set({ isDrawn: true }).where(eq(episodes.id, 1))
    await seedEpisodes(db, LATEST_EPISODE)

    const rows = await db.select().from(episodes).orderBy(episodes.id)
    expect(rows).toHaveLength(LATEST_EPISODE)
    expect(rows[0]).toEqual({ id: 1, drawDate: '20021207', isDrawn: true })
    expect(rows[500]).toEqual({ id: 501, drawDate: '20120707', isDrawn: false })
    db.$client.close()
})

test('저장하지 못하면 종료 코드가 0 이 아니다', async () => {
    const { exited } = Bun.spawn([process.execPath, 'scripts/luck/seed-episodes.ts'], {
        env: { ...process.env, LUCK_TURSO_DATABASE_URL: 'file::memory:' },
        stdio: ['ignore', 'ignore', 'ignore'],
    })

    expect(await exited).not.toBe(0)
})
