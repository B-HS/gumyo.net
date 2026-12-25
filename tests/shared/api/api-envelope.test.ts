import { describe, expect, test } from 'bun:test'
import { z } from 'zod'
import {
    createApiDataSchema,
    createApiPageSchema,
    createErrorBody,
    createPathIdSchema,
    createSuccessBody,
    entityIdSchema,
    isoDateStringSchema,
    offsetIsoDateStringSchema,
} from '@shared/api/api-envelope'

const PAGINATION = { page: 1, limit: 20, total: 1, totalPages: 1 }

describe('응답 스키마', () => {
    test('봉투를 벗겨 data 만 돌려준다', () => {
        const schema = createApiDataSchema(z.array(z.object({ modelId: z.string() })))

        expect(schema.parse({ success: true, data: [{ modelId: 'llama3', contextWindow: 8192 }] })).toEqual([{ modelId: 'llama3' }])
    })

    test('봉투가 없는 응답과 data 가 다른 응답은 거절한다', () => {
        const schema = createApiDataSchema(z.array(z.object({ modelId: z.string() })))

        expect(schema.safeParse([{ modelId: 'llama3' }]).success).toBe(false)
        expect(schema.safeParse({ success: true }).success).toBe(false)
        expect(schema.safeParse({ success: false, data: [] }).success).toBe(false)
        expect(schema.safeParse({ success: true, data: [{ displayName: '이름만' }] }).success).toBe(false)
    })

    test('쪽 목록은 data 와 pagination 을 함께 돌려준다', () => {
        const schema = createApiPageSchema(entityIdSchema)

        expect(schema.parse({ success: true, data: [3], pagination: PAGINATION })).toEqual({ data: [3], pagination: PAGINATION })
    })

    test('totalPages 가 없는 쪽 정보는 거절한다', () => {
        const { page, limit, total } = PAGINATION

        expect(createApiPageSchema(entityIdSchema).safeParse({ success: true, data: [], pagination: { page, limit, total } }).success).toBe(false)
    })

    test('식별자는 1 이상의 정수다', () => {
        expect([1, 0, -1, 1.5].map((id) => entityIdSchema.safeParse(id).success)).toEqual([true, false, false, false])
    })

    test('주소에 넣는 문자 ID 는 길이가 맞고 경로를 바꾸지 않는 값만 받는다', () => {
        const schema = createPathIdSchema(3, '입력값을 확인하세요.')

        expect(['a', '...', '/?#'].map((id) => schema.safeParse(id).success)).toEqual([true, true, true])
        expect(['', '.', '..', 'abcd', 1].map((id) => schema.safeParse(id).error?.issues[0]?.message)).toEqual(Array(5).fill('입력값을 확인하세요.'))
    })

    test('시간대가 붙은 시각은 offset 스키마만 받는다', () => {
        expect(isoDateStringSchema.safeParse('2026-12-25T00:00:00.000Z').success).toBe(true)
        expect(isoDateStringSchema.safeParse('2026-12-25T09:00:00+09:00').success).toBe(false)
        expect(offsetIsoDateStringSchema.safeParse('2026-12-25T09:00:00+09:00').success).toBe(true)
    })
})

describe('봉투 만들기', () => {
    test('성공 봉투', () => {
        expect(createSuccessBody({ id: 1 })).toEqual({ success: true, data: { id: 1 } })
    })

    test('details 가 없으면 칸을 만들지 않는다', () => {
        expect(createErrorBody('NOT_FOUND', '없다')).toStrictEqual({ success: false, error: { code: 'NOT_FOUND', message: '없다' } })
        expect(createErrorBody('RATE_LIMITED', '많다', { limit: 60 })).toStrictEqual({
            success: false,
            error: { code: 'RATE_LIMITED', message: '많다', details: { limit: 60 } },
        })
    })
})
