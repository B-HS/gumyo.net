import { beforeEach, expect, mock, test } from 'bun:test'
import { drizzle } from 'drizzle-orm/mysql-proxy'

type Query = { sql: string; params: unknown[] }

const queries: Query[] = []
let isTripFound = true

const answer = (sql: string) => {
    if (sql.startsWith('select count(')) return [[3]]
    if (sql.includes('from `trip_trip`') && isTripFound) return [['trip']]
    return sql.startsWith('select') ? [] : [{ insertId: 0 }]
}

const db = drizzle(async (sql, params) => {
    queries.push({ sql, params })
    return { rows: answer(sql) }
})
const transaction = <Result>(run: (tx: typeof db) => Promise<Result>) => run(db)
void mock.module('@shared/trip/server/db/client', () => ({ getDb: () => ({ transaction }) }))

const { setTripLike } = await import('@entities/trip/trip/trip-like.repository')
const { setTripFavorite } = await import('@entities/trip/trip/trip-favorite.repository')

const findTripUpdates = () => queries.filter(({ sql }) => sql.startsWith('update `trip_trip`'))

beforeEach(() => {
    queries.length = 0
    isTripFound = true
})

test.each([true, false])('좋아요를 %p 로 바꿔도 여행의 revision 과 고친 시각은 그대로다', async (liked) => {
    expect(await setTripLike('trip', 'user', liked)).toEqual({ count: 3, liked })
    expect(findTripUpdates()).toEqual([
        {
            sql: 'update `trip_trip` set `like_count` = ?, `updated_at` = `trip_trip`.`updated_at` where `trip_trip`.`id` = ?',
            params: [3, 'trip'],
        },
    ])
})

test.each([true, false])('즐겨찾기를 %p 로 바꿔도 여행을 고치지 않는다', async (isFavorite) => {
    await setTripFavorite('user', 'trip', isFavorite)

    expect(queries.at(-1)?.sql).toStartWith(isFavorite ? 'insert into `trip_favorite`' : 'delete from `trip_favorite`')
    expect(findTripUpdates()).toEqual([])
})

test('없는 여행에는 좋아요와 즐겨찾기를 남기지 않는다', async () => {
    isTripFound = false

    await expect(setTripLike('trip', 'user', true)).rejects.toMatchObject({ code: 'NOT_FOUND' })
    await expect(setTripFavorite('user', 'trip', true)).rejects.toMatchObject({ code: 'NOT_FOUND' })
    expect(queries).toHaveLength(2)
})
