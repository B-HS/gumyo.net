import { expect, test } from 'bun:test'
import { ApiError, isNotFoundError } from '@shared/api/api-error'
import { getConsoleErrorMessage } from '@shared/gumyo/lib/error-message'

const FALLBACK = '끊지 못했습니다.'
const ENGLISH = 'Something went wrong'

test('코드마다 한국어 문장을 고르고 화면의 문장이 먼저다', () => {
    expect(getConsoleErrorMessage(new ApiError('FORBIDDEN', ENGLISH), FALLBACK)).toBe('권한이 없습니다.')
    expect(getConsoleErrorMessage(new ApiError('FORBIDDEN'), FALLBACK, { FORBIDDEN: '본인만 할 수 있습니다.' })).toBe('본인만 할 수 있습니다.')
})

test('모르는 코드와 다른 오류는 hub 의 영어 대신 기본 문장이다', () => {
    expect(getConsoleErrorMessage(new ApiError('ODD_CODE', ENGLISH), FALLBACK)).toBe(FALLBACK)
    expect(getConsoleErrorMessage(new ApiError('constructor', ENGLISH), FALLBACK)).toBe(FALLBACK)
    expect(getConsoleErrorMessage(new Error(ENGLISH), FALLBACK)).toBe(FALLBACK)
})

test('없는 대상은 코드가 달라도 이미 없는 항목이다', () => {
    const error = new ApiError('SESSION_NOT_FOUND', ENGLISH, { status: 404 })

    expect(isNotFoundError(error)).toBe(true)
    expect(getConsoleErrorMessage(error, FALLBACK)).toBe('이미 없는 항목입니다.')
    expect(isNotFoundError(new ApiError('FORBIDDEN'))).toBe(false)
})

test('요청이 많을 때는 아는 만큼만 남은 시간을 적는다', () => {
    const limited = new ApiError('RATE_LIMITED', ENGLISH, { status: 429, details: { retryAfterSeconds: 30 } })

    expect(getConsoleErrorMessage(limited, FALLBACK)).toBe('요청이 많습니다. 30초 뒤 다시 시도하세요.')
    expect(getConsoleErrorMessage(new ApiError('RATE_LIMITED'), FALLBACK)).toBe('요청이 많습니다. 잠시 뒤 다시 시도하세요.')
})
