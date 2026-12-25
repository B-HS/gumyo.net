import { beforeEach, expect, mock, test } from 'bun:test'
import { DrizzleQueryError } from 'drizzle-orm/errors'
import { trip } from '@shared/trip/server/db/schema/trip'
import { createFakeTripDb } from '@tests/support/trip/fake-trip-db'

const TRIP_ID = 'trip'

const db = createFakeTripDb()
void mock.module('@shared/trip/server/db/client', () => ({ getDb: db.getDb }))

const { updateShareSettings } = await import('@entities/trip/trip/trip-share.repository')

const throwQueryError = (code: string) => () => {
    throw new DrizzleQueryError('update', [], Object.assign(new Error(code), { code }))
}

beforeEach(() => {
    db.store(trip, [{ id: TRIP_ID, shareSlug: null, destination: 'Osaka, Japan' }])
    db.getDb.mockClear()
    db.beforeUpdate.mockReset()
})

test('주소를 만들고 저장하는 동안 연결을 한 번만 잡는다', async () => {
    const settings = await updateShareSettings(TRIP_ID, { isPublic: true })

    expect(settings).toEqual({ slug: expect.stringMatching(/^osaka-japan-[0-9a-z]{8}$/), isPublic: true })
    expect(db.getDb).toHaveBeenCalledTimes(1)
})

test('동시에 저장한 주소와 겹치면 이미 쓰는 주소라고 알린다', async () => {
    db.beforeUpdate.mockImplementation(throwQueryError('ER_DUP_ENTRY'))

    await expect(updateShareSettings(TRIP_ID, { isPublic: true, slug: 'osaka' })).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
        message: 'error.slugTaken',
    })
    expect(db.getDb).toHaveBeenCalledTimes(1)
})

test('만든 주소가 겹치면 다른 주소로 다시 저장한다', async () => {
    db.beforeUpdate.mockImplementationOnce(throwQueryError('ER_DUP_ENTRY'))
    const { slug } = await updateShareSettings(TRIP_ID, { isPublic: true })
    const attempts = db.beforeUpdate.mock.calls.map(([, values]) => values.shareSlug)

    expect(attempts).toHaveLength(2)
    expect(attempts[1]).toBe(slug)
    expect(attempts[0]).not.toBe(slug)
})

test('다른 DB 오류는 주소가 겹친 것으로 바꾸지 않는다', async () => {
    db.beforeUpdate.mockImplementation(throwQueryError('ER_LOCK_DEADLOCK'))

    await expect(updateShareSettings(TRIP_ID, { isPublic: true, slug: 'osaka' })).rejects.toBeInstanceOf(DrizzleQueryError)
})

test('긴 목적지로 만든 주소도 칸의 길이를 넘지 않는다', async () => {
    db.store(trip, [{ id: TRIP_ID, shareSlug: null, destination: 'a'.repeat(120) }])
    const { slug } = await updateShareSettings(TRIP_ID, { isPublic: true })

    expect(slug).toHaveLength(64)
})
