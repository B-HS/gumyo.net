import { expect, test } from 'bun:test'
import { toAuthApiError } from '@shared/gumyo/lib/to-auth-api-error'

test.each([
    [{ status: 401 }, 'UNAUTHORIZED'],
    [{ status: 403 }, 'FORBIDDEN'],
    [{ status: 429 }, 'RATE_LIMITED'],
    [{ status: 502 }, 'INTERNAL_ERROR'],
    [{ status: 400, code: 'LAST_ADMIN', message: 'last admin' }, 'LAST_ADMIN'],
    [{ status: 401, code: 'INVALID_TOKEN' }, 'INVALID_TOKEN'],
])('%j 의 코드와 상태를 남긴다', (error, code) => {
    expect(toAuthApiError(error)).toMatchObject({ name: 'ApiError', code, status: error.status })
})
