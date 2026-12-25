import { afterAll, describe, expect, test } from 'bun:test'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { eq, sql } from 'drizzle-orm'
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createLibsqlDb } = await import('@shared/server/db/create-libsql-db')

const episode = sqliteTable('episode', { id: integer('id').primaryKey(), title: text('title').notNull() })
const schema = { episode }

const root = mkdtempSync(join(tmpdir(), 'create-libsql-db-'))

afterAll(() => rmSync(root, { recursive: true, force: true }))

describe('로컬 파일 DB', () => {
    test.each([
        ['절대 경로', `file:${join(root, 'absolute/nested/test.db')}`, 'absolute/nested/test.db'],
        ['빗금 세 개', `file://${join(root, 'slashes/test.db')}`, 'slashes/test.db'],
        ['상대 경로', `file:${relative(process.cwd(), join(root, 'relative/test.db'))}`, 'relative/test.db'],
        ['인코딩한 이름', `file:${join(root, 'with%20space/test.db')}`, 'with space/test.db'],
    ])('%s: 폴더를 만들고 조회와 저장을 한다', async (_name, url, path) => {
        const db = createLibsqlDb({ schema, url })
        await db.run(sql`create table episode (id integer primary key, title text not null)`)
        await db.insert(episode).values({ id: 1, title: '1회' })

        expect(await db.query.episode.findFirst({ where: eq(episode.id, 1) })).toEqual({ id: 1, title: '1회' })
        expect(existsSync(join(root, path))).toBe(true)

        db.$client.close()
        expect(db.$client.closed).toBe(true)
    })

    test('메모리 DB 는 폴더 없이 연다', async () => {
        const db = createLibsqlDb({ schema, url: 'file::memory:' })

        expect((await db.run(sql`select 1 as value`)).rows[0]?.value).toBe(1)
        db.$client.close()
    })
})

test('원격 주소는 만들 때 접속하지 않고 폴더도 만들지 않는다', () => {
    const db = createLibsqlDb({ schema, url: 'libsql://db.example.test', authToken: 'token' })

    expect(db.$client.protocol).toBe('http')
    db.$client.close()
})

test('원격 DB 에 토큰을 보낸다', async () => {
    const authorizations: (string | null)[] = []
    const server = Bun.serve({
        port: 0,
        hostname: '127.0.0.1',
        fetch: ({ headers }) => {
            authorizations.push(headers.get('Authorization'))
            return new Response(null, { status: 500 })
        },
    })
    const db = createLibsqlDb({ schema, url: server.url.origin, authToken: 'token' })

    await expect(db.$client.execute('select 1')).rejects.toThrow()
    expect(new Set(authorizations)).toEqual(new Set(['Bearer token']))
    db.$client.close()
    await server.stop(true)
})
