import { expect, test } from 'bun:test'
import { ApiError } from '@shared/api/api-error'
import { readRefusedFields } from '@shared/api/read-refused-fields'

test('hub 가 거절한 칸을 이유와 함께 읽는다', () => {
    const fields = [{ path: 'name', reason: 'too_long' }, { path: 'email' }]
    expect(readRefusedFields(new ApiError('VALIDATION_ERROR', undefined, { details: { fields } }))).toEqual(fields)
})

test.each([
    ['칸을 말하지 않은 실패', new ApiError('NETWORK')],
    ['모양이 다른 답', new ApiError('VALIDATION_ERROR', undefined, { details: { fields: ['name'] } })],
    ['ApiError 가 아닌 것', new Error('실패')],
])('%s 는 빈 목록이다', (_name, error) => {
    expect(readRefusedFields(error)).toEqual([])
})
