import { expect, test } from 'bun:test'
import { ApiError } from '@shared/api/api-error'
import { getSaveErrorKey } from '@shared/iidx-rank/lib/get-save-error-key'

test('계정이 바뀐 저장만 따로 알린다', () => {
    expect(getSaveErrorKey(new ApiError('VIEWER_CHANGED', undefined, { status: 409 }), 'checker.saveError')).toBe('auth.viewerChanged')
    expect(getSaveErrorKey(new ApiError('AUTH_REQUIRED'), 'checker.saveError')).toBe('checker.saveError')
    expect(getSaveErrorKey(new Error('VIEWER_CHANGED'), 'checker.saveError')).toBe('checker.saveError')
})
