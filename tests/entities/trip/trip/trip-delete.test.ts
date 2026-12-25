import { expect, mock, test } from 'bun:test'
import { trip, tripDay } from '@shared/trip/server/db/schema/trip'
import { createFakeTripDb } from '@tests/support/trip/fake-trip-db'

const { getDb, removedIds, store } = createFakeTripDb()

mock.module('@shared/trip/server/db/client', () => ({ getDb }))
mock.module('@entities/trip/upload/upload-purge.repository', () => ({ purgeTripUploadObjects: mock(async () => {}) }))

const { deleteTrip } = await import('@entities/trip/trip/trip.repository')

test('일정이 종류를 붙잡고 있으므로 날짜를 여행보다 먼저 지운다', async () => {
    store(trip, [{ id: 'trip-1' }, { id: 'trip-2' }])
    store(tripDay, [
        { id: 'day-1', tripId: 'trip-1' },
        { id: 'day-2', tripId: 'trip-2' },
    ])
    await deleteTrip('trip-1')

    expect(removedIds).toEqual(['day-1', 'trip-1'])
})
