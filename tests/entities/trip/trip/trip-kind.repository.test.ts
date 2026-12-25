import { beforeEach, expect, mock, test } from 'bun:test'
import { scheduleKindsSaveSchema } from '@entities/trip/trip/trip.validate'
import { trip, tripScheduleItem, tripScheduleKind } from '@shared/trip/server/db/schema/trip'
import { createFakeTripDb } from '@tests/support/trip/fake-trip-db'

const TRIP_ID = 'trip'
const A = '7d5ab8c0-38ab-4f0a-9f6c-4a7a0b0f7f1a'
const B = '7d5ab8c0-38ab-4f0a-9f6c-4a7a0b0f7f1b'
const C = '7d5ab8c0-38ab-4f0a-9f6c-4a7a0b0f7f1c'

const db = createFakeTripDb()
void mock.module('@shared/trip/server/db/client', () => ({ getDb: db.getDb }))

const { saveScheduleKinds } = await import('@entities/trip/trip/trip-kind.repository')

const save = (keptIds: string[], replacements: Record<string, string>) => {
    const kinds = keptIds.map((id) => ({ id, key: id, label: id.slice(-1), legendLabel: id.slice(-1) }))
    const input = scheduleKindsSaveSchema.parse({ kinds, replacements })
    return saveScheduleKinds(TRIP_ID, input.kinds, input.replacements)
}

beforeEach(() => {
    db.store(trip, [{ id: TRIP_ID, updatedAt: new Date(0), revision: 0 }])
    db.store(
        tripScheduleKind,
        [A, B, C].map((id) => ({ id, tripId: TRIP_ID, key: id })),
    )
    db.store(tripScheduleItem, [
        { id: 'item-a', kindId: A },
        { id: 'item-b', kindId: B },
    ])
})

test('바꿀 종류도 지웠으면 이어진 교체를 끝까지 따라간다', async () => {
    const saved = await save([C], { [A]: B, [B]: C })

    expect(saved.ids).toEqual([C])
    expect(db.read(tripScheduleItem).map((row) => row.kindId)).toEqual([C, C])
    expect(db.read(tripScheduleKind).map((row) => row.id)).toEqual([C])
})

test.each([
    ['교체를 정하지 않음', {}],
    ['교체가 서로를 가리킴', { [A]: B, [B]: A }],
    ['남지 않은 종류로 끝남', { [A]: B }],
    ['다른 여행의 종류로 바꿈', { [A]: '7d5ab8c0-38ab-4f0a-9f6c-4a7a0b0f7f1d', [B]: C }],
])('%s: 쓰는 종류를 지우지 않고 거절한다', async (_, replacements) => {
    await expect(save([C], replacements)).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: 'error.replacementKindRequired' })
    expect(db.read(tripScheduleKind)).toHaveLength(3)
})

test('쓰지 않는 종류는 교체를 정하지 않아도 지운다', async () => {
    await save([A, B], {})

    expect(db.read(tripScheduleKind).map((row) => row.id)).toEqual([A, B])
})
