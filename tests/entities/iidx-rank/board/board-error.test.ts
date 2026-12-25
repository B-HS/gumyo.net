import { expect, test } from 'bun:test'
import { getBoardErrorKey } from '@entities/iidx-rank/board/board-error'
import { API_REQUEST_FAILED_CODE } from '@shared/iidx-rank/lib/get-api-error-code'

test.each([
    ['RATE_LIMITED', 'board.errorRateLimited'],
    ['FORBIDDEN', 'board.errorForbidden'],
    ['VALIDATION_ERROR', 'board.errorInvalidInput'],
    ['INVALID_CONTENT', 'board.errorInvalidInput'],
    ['MALFORMED_JSON', 'board.errorInvalidInput'],
    ['PAYLOAD_TOO_LARGE', 'board.errorTooLarge'],
    ['AUTH_REQUIRED', 'auth.errors.SESSION_EXPIRED'],
    ['ORIGIN_NOT_ALLOWED', 'auth.errors.INVALID_ORIGIN'],
] as const)('%s 는 이유를 알 수 있는 문구로 바꾼다', (code, key) => {
    expect(getBoardErrorKey(code)).toBe(key)
})

test.each(['POST_NOT_FOUND', API_REQUEST_FAILED_CODE])('%s 는 부르는 화면의 문구를 쓰도록 null 이다', (code) => {
    expect(getBoardErrorKey(code)).toBeNull()
})
