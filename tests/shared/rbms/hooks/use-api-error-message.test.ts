import { expect, test } from 'bun:test'
import { ApiError } from '@shared/api/api-error'
import en from '@shared/rbms/messages/en.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(en, 'en')

const { useApiErrorMessage, useMutationErrorMessage } = await import('@shared/rbms/hooks/use-api-error-message')

const KOREAN = '난이도표를 찾을 수 없습니다.'

test('아는 코드는 화면의 언어로 바꾼다', () => {
    expect(useApiErrorMessage()(new ApiError('IR_TABLE_NOT_FOUND', KOREAN, { status: 404 }))).toBe('The difficulty table could not be found.')
})

test('한도와 점검은 서버가 준 만큼 기다리게 한다', () => {
    const getMessage = useApiErrorMessage()
    const refuse = (code: string, status: number, retryAfterSeconds?: number) =>
        getMessage(new ApiError(code, KOREAN, { status, details: { retryAfterSeconds } }))

    expect(refuse('RATE_LIMITED', 429, 1)).toBe('Too many requests. Please try again in 1 second.')
    expect(refuse('RATE_LIMITED', 429)).toBe('Too many requests. Please try again in a moment.')
    expect(refuse('SERVICE_UNAVAILABLE', 503, 60)).toBe('The server is under maintenance. Please try again in 60 seconds.')
})

test('모르는 코드는 서버의 문장을 쓰고 문장이 없으면 상태를 보인다', () => {
    expect(useApiErrorMessage()(new ApiError('SOMETHING_NEW', '서버 문구', { status: 502 }))).toBe('서버 문구')
    expect(useApiErrorMessage()(new ApiError('INVALID_RESPONSE', undefined, { status: 502 }))).toBe('The request failed (502)')
})

test('연결 실패와 다른 오류는 부르는 쪽의 문장에 맡긴다', () => {
    ;[new ApiError('NETWORK'), new TypeError('x'), null].forEach((error) => {
        expect(useApiErrorMessage()(error)).toBeNull()
        expect(useMutationErrorMessage()(error)).toBe(en.pages.errors.unknown)
    })
})
