import { expect, mock, test } from 'bun:test'
import { ApiError } from '@shared/api/api-error'

const notFound = mock(() => {
    throw new Error('404')
})

mock.module('next/navigation', () => ({ notFound, unstable_rethrow: () => undefined }))

const { findOrNotFound } = await import('@widgets/rbms/ai/find-or-not-found.server')

test('hub 가 없다고 한 것만 404 로 연다', async () => {
    await expect(findOrNotFound(Promise.reject(new ApiError('TRAINING_CHART_NOT_FOUND', undefined, { status: 404 })))).rejects.toThrow('404')
})

test.each([
    ['서버 오류', new ApiError('INTERNAL_ERROR')],
    ['끊긴 연결', new ApiError('NETWORK')],
    ['로그인 만료', new ApiError('UNAUTHORIZED')],
])('%s 는 화면이 다시 읽게 둔다', async (_name, error) => {
    notFound.mockClear()
    await findOrNotFound(Promise.reject(error))

    expect(notFound).not.toHaveBeenCalled()
})
