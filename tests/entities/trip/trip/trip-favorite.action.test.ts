import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { ApiError } from '@shared/api/api-error'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const TRIP_ID = '0f9a4f0e-6a1b-4c1d-8e2f-3a4b5c6d7e8f'

const requireUser = mock(async () => ({ id: 'user-1' }))
const assertTripAccess = mock<(tripId: string, userId: string, level: string) => Promise<string>>(async () => 'viewer')
const setTripFavorite = mock<(userId: string, tripId: string, isFavorite: boolean) => Promise<void>>(async () => {})

mock.module('@entities/trip/auth/session.server', () => ({ requireUser }))
mock.module('@entities/trip/trip/trip.access', () => ({ assertTripAccess }))
mock.module('@entities/trip/trip/trip-favorite.repository', () => ({ setTripFavorite }))

const { toggleFavoriteAction } = await import('@entities/trip/trip/trip-favorite.action')

beforeEach(() => [requireUser, assertTripAccess, setTripFavorite].forEach((fake) => fake.mockClear()))

describe('toggleFavoriteAction', () => {
    test('볼 수 있는 사람의 즐겨찾기를 저장한다', async () => {
        expect(await toggleFavoriteAction(TRIP_ID, true)).toEqual({ success: true, data: { id: TRIP_ID, isFavorite: true } })
        expect(assertTripAccess).toHaveBeenCalledWith(TRIP_ID, 'user-1', 'view')
        expect(setTripFavorite).toHaveBeenCalledWith('user-1', TRIP_ID, true)
    })

    test('볼 수 없는 여행은 저장하지 않는다', async () => {
        assertTripAccess.mockRejectedValueOnce(new ApiError('NOT_FOUND', 'error.tripNotFound'))

        expect(await toggleFavoriteAction(TRIP_ID, true)).toMatchObject({
            success: false,
            error: { code: 'NOT_FOUND', message: 'error.tripNotFound' },
        })
        expect(setTripFavorite).not.toHaveBeenCalled()
    })

    test('로그인하지 않았으면 저장하지 않는다', async () => {
        requireUser.mockRejectedValueOnce(new Error('NEXT_REDIRECT'))

        await expect(toggleFavoriteAction(TRIP_ID, true)).rejects.toThrow('NEXT_REDIRECT')
        expect(setTripFavorite).not.toHaveBeenCalled()
    })

    test('여행 id 의 모양이 틀리면 저장하지 않는다', async () => {
        expect(await toggleFavoriteAction('../trip', true)).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
        expect(setTripFavorite).not.toHaveBeenCalled()
    })
})
