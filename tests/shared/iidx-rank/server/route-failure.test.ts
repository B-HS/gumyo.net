import { afterEach, expect, spyOn, test } from 'bun:test'
import { notFound } from 'next/navigation'
import { ApiError } from '@shared/api/api-error'
import { failWithLog } from '@shared/iidx-rank/server/route-failure'

const FAILURE = { code: 'USERS_UNAVAILABLE', message: '사용자 목록을 불러오지 못했습니다.', status: 503 }

const log = spyOn(console, 'error').mockImplementation(() => {})

afterEach(() => log.mockClear())

test('이유를 한 번 기록하고 route 의 코드로 답한다', async () => {
    const error = new TypeError('disk is full')
    const response = failWithLog(error, FAILURE)

    expect([response.status, await response.json()]).toEqual([503, { success: false, error: { code: FAILURE.code, message: FAILURE.message } }])
    expect(log.mock.calls).toEqual([['[iidx-rank] USERS_UNAVAILABLE', error]])
})

test('실패한 쿼리의 값은 기록하지 않는다', () => {
    failWithLog(Object.assign(new Error('Failed query: hidden@example.com'), { query: 'select ?', params: ['hidden@example.com'] }), FAILURE)

    expect(log).toHaveBeenCalledTimes(1)
    expect(Bun.inspect(log.mock.calls)).toContain('select ?')
    expect(Bun.inspect(log.mock.calls)).not.toContain('hidden@example.com')
})

test('이미 기록한 ApiError 는 다시 기록하지 않는다', () => {
    expect(failWithLog(new ApiError('FILE_STORAGE_UNAVAILABLE'), FAILURE).status).toBe(503)
    expect(log).not.toHaveBeenCalled()
})

test('Next 의 이동과 없음 신호는 그대로 던진다', () => {
    const readSignal = () => {
        try {
            return notFound()
        } catch (error) {
            return error
        }
    }

    expect(() => failWithLog(readSignal(), FAILURE)).toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
    expect(log).not.toHaveBeenCalled()
})
