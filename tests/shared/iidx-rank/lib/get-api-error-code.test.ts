import { describe, expect, test } from 'bun:test'
import { ApiError } from '@shared/api/api-error'
import { getApiErrorCode } from '@shared/iidx-rank/lib/get-api-error-code'

describe('getApiErrorCode', () => {
    test.each(['AUTH_REQUIRED', 'INTERNAL_ERROR'])('서버가 보낸 %s 를 그대로 돌려준다', (code) => {
        expect(getApiErrorCode(new ApiError(code))).toBe(code)
    })

    test.each([new ApiError('NETWORK'), new ApiError('INVALID_RESPONSE'), new Error('AUTH_REQUIRED'), null])('%p 는 REQUEST_FAILED 다', (error) => {
        expect(getApiErrorCode(error)).toBe('REQUEST_FAILED')
    })
})
