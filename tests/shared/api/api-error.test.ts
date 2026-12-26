import { afterEach, beforeEach, describe, expect, type Mock, spyOn, test } from 'bun:test'
import { inspect } from 'node:util'
import { DrizzleQueryError } from 'drizzle-orm'
import { z } from 'zod'
import {
    ApiError,
    COMMON_ERROR_MESSAGE,
    COMMON_ERROR_STATUS,
    describeApiError,
    getErrorMessage,
    getServerMessage,
    isApiError,
    toApiError,
    toLoggableError,
    toNetworkError,
} from '@shared/api/api-error'

let consoleError: Mock<typeof console.error>

beforeEach(() => {
    consoleError = spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
    consoleError.mockRestore()
})

describe('ApiError', () => {
    test('공통 코드는 정해 둔 상태를 쓴다', () => {
        expect(COMMON_ERROR_STATUS).toEqual({
            VALIDATION_ERROR: 400,
            MALFORMED_JSON: 400,
            UNAUTHORIZED: 401,
            FORBIDDEN: 403,
            NOT_FOUND: 404,
            CONFLICT: 409,
            PRECONDITION_FAILED: 412,
            PAYLOAD_TOO_LARGE: 413,
            PRECONDITION_REQUIRED: 428,
            RATE_LIMITED: 429,
            INTERNAL_ERROR: 500,
            INVALID_RESPONSE: 500,
            NETWORK: 0,
        })
        Object.entries(COMMON_ERROR_STATUS).forEach(([code, status]) => expect(new ApiError(code).status).toBe(status))
    })

    test('표에 없는 코드는 넘긴 상태를 쓰고, 넘기지 않으면 500 이다', () => {
        expect(new ApiError('UPLOAD_NOT_CONFIGURED', undefined, { status: 503 }).status).toBe(503)
        expect(new ApiError('UPLOAD_NOT_CONFIGURED').status).toBe(500)
        expect(new ApiError('constructor').status).toBe(500)
    })

    test('넘긴 상태가 표보다 먼저다', () => {
        expect(new ApiError('INVALID_RESPONSE', undefined, { status: 502 }).status).toBe(502)
        expect(new ApiError('INTERNAL_ERROR', undefined, { status: 0 }).status).toBe(0)
    })

    test('문구가 없으면 코드를 문구로 쓴다', () => {
        expect(new ApiError('FORBIDDEN').message).toBe('FORBIDDEN')
        expect(new ApiError('FORBIDDEN', 'error.forbidden').message).toBe('error.forbidden')
    })

    test('서버가 보낸 문구만 꺼내고, 코드만 있으면 null 이다', () => {
        expect(getServerMessage(new ApiError('FORBIDDEN', '권한이 없습니다.'))).toBe('권한이 없습니다.')
        expect(getServerMessage(new ApiError('FORBIDDEN'))).toBeNull()
    })

    test('ApiError 인지 가린다', () => {
        expect(isApiError(new ApiError('NOT_FOUND'))).toBe(true)
        expect(isApiError(new Error('NOT_FOUND'))).toBe(false)
        expect(isApiError({ code: 'NOT_FOUND', status: 404 })).toBe(false)
    })
})

describe('getErrorMessage', () => {
    test.each([
        ['코드의 문구가 서버의 문구보다 먼저다', new ApiError('CONFLICT', '서버 문구'), '표의 문구'],
        ['표에 없으면 서버의 문구를 쓴다', new ApiError('FORBIDDEN', '서버 문구'), '서버 문구'],
        ['코드만 있으면 기본 문구를 쓴다', new ApiError('FORBIDDEN'), '기본 문구'],
        ['객체에 원래 있는 이름을 코드로 받아도 기본 문구를 쓴다', new ApiError('constructor'), '기본 문구'],
        ['ApiError 가 아니면 원래 문구를 보이지 않는다', new Error('boom'), '기본 문구'],
    ])('%s', (_name, error, message) => {
        expect(getErrorMessage(error, { CONFLICT: '표의 문구' }, '기본 문구')).toBe(message)
    })
})

describe('기다리면 풀리는 거절', () => {
    test.each([
        [undefined, '잠시'],
        [{ retryAfterSeconds: 0 }, '잠시'],
        [{ retryAfterSeconds: 'soon' }, '잠시'],
        [{ retryAfterSeconds: 60 }, '60초'],
        [{ retryAfterSeconds: 121 }, '3분'],
        [{ retryAfterSeconds: 7201 }, '3시간'],
    ])('%p 이면 %s 뒤에 다시 하라고 한다', (details, wait) => {
        const readMessage = (code: string) => getErrorMessage(new ApiError(code, 'hub', { details }), COMMON_ERROR_MESSAGE, '기본 문구')

        expect(readMessage('RATE_LIMITED')).toBe(`요청이 많습니다. ${wait} 뒤 다시 시도하세요.`)
        expect(readMessage('SERVICE_UNAVAILABLE')).toBe(`지금은 사용할 수 없습니다. ${wait} 뒤 다시 시도하세요.`)
    })
})

describe('describeApiError', () => {
    test('코드, 상태, 원인만 적고 서버의 문장은 적지 않는다', () => {
        expect(describeApiError(new ApiError('FORBIDDEN', 'visitor@example.com'))).toBe('FORBIDDEN (403)')
        expect(describeApiError(new ApiError('NETWORK', undefined, { cause: 'ECONNRESET' }))).toBe('NETWORK (0): ECONNRESET')
    })
})

describe('toLoggableError', () => {
    const EMAIL = 'visitor@example.com'
    const QUERY = 'insert into `user` (`id`, `email`) values (?, ?)'
    const createQueryError = () => {
        const cause = Object.assign(new Error(`Duplicate entry '${EMAIL}' for key 'email'`), { code: 'ER_DUP_ENTRY', sql: `values ('${EMAIL}')` })
        return new DrizzleQueryError(QUERY, ['u1', `${EMAIL}\n    at ${EMAIL}`], cause)
    }

    test.each([
        ['DB 오류', createQueryError],
        ['DB 오류가 원인인 오류', () => new Error(`${EMAIL} 을 저장하지 못했다`, { cause: createQueryError() })],
    ])('%s 에서 저장하던 값을 빼고 쿼리, 원인의 코드, 스택의 위치를 남긴다', (_name, createError) => {
        const text = inspect(toLoggableError(createError()), { depth: null })

        expect(text).not.toContain(EMAIL)
        expect(text).toContain(QUERY)
        expect(text).toContain('ER_DUP_ENTRY')
        expect(text).toContain(import.meta.file)
    })

    test('원인이 자기 자신을 가리켜도 끝난다', () => {
        const error = createQueryError()
        error.cause = error

        expect(toLoggableError(error)).toHaveLength(1)
    })

    test('DB 오류가 아니면 그대로 돌려준다', () => {
        const error = new TypeError('boom', { cause: new Error('원인') })

        expect(toLoggableError(error)).toBe(error)
        expect(toLoggableError('boom')).toBe('boom')
    })
})

describe('toNetworkError', () => {
    test('연결 실패는 NETWORK 와 상태 0 이다', () => {
        expect(toNetworkError(new TypeError('fetch failed'))).toMatchObject({ name: 'ApiError', code: 'NETWORK', status: 0 })
    })

    test.each([
        [
            '시스템의 코드',
            new TypeError('fetch failed', { cause: Object.assign(new Error('connect ECONNREFUSED 10.0.0.1:9999'), { code: 'ECONNREFUSED' }) }),
            'ECONNREFUSED',
        ],
        ['시간 초과의 이름', new DOMException('timed out', 'TimeoutError'), 'TimeoutError'],
        ['코드가 아닌 값은 빼고 이름', Object.assign(new TypeError('visitor@example.com'), { code: 'visitor@example.com' }), 'TypeError'],
    ])('기록에 쓸 원인으로 %s 만 남긴다', (_name, error, cause) => {
        const failure = toNetworkError(error)

        expect(failure.cause).toBe(cause)
        expect(inspect(failure)).not.toMatch(/10\.0\.0\.1|visitor@/)
    })

    test('취소는 그대로 돌려준다', () => {
        const controller = new AbortController()
        controller.abort()

        expect(toNetworkError(controller.signal.reason)).toBe(controller.signal.reason)
    })
})

describe('toApiError', () => {
    test('ApiError 는 그대로 돌려준다', () => {
        const error = new ApiError('CONFLICT', '이미 있다', { details: { existing: 1 } })

        expect(toApiError(error)).toBe(error)
        expect(consoleError).not.toHaveBeenCalled()
    })

    test('입력 검사 오류는 첫 번째 문구를 남긴다', () => {
        const result = z.object({ name: z.string('error.nameRequired'), age: z.number('error.ageRequired') }).safeParse({})

        expect(toApiError(result.error)).toMatchObject({ code: 'VALIDATION_ERROR', message: 'error.nameRequired', status: 400 })
        expect(consoleError).not.toHaveBeenCalled()
    })

    test('알 수 없는 오류는 기록하고 원래 문구를 내보내지 않는다', () => {
        const error = new Error('connect ECONNREFUSED')

        expect(toApiError(error)).toMatchObject({ code: 'INTERNAL_ERROR', message: 'INTERNAL_ERROR', status: 500 })
        expect(consoleError.mock.calls[0]).toContain(error)
    })

    test('DB 오류를 기록할 때 저장하던 값을 넣지 않는다', () => {
        toApiError(new DrizzleQueryError('select * from `session` where `token` = ?', ['SESSION-TOKEN']))

        expect(consoleError).toHaveBeenCalledTimes(1)
        expect(inspect(consoleError.mock.calls, { depth: null })).not.toContain('SESSION-TOKEN')
    })
})
