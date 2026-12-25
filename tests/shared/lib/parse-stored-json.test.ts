import { describe, expect, test } from 'bun:test'
import { z } from 'zod'
import { parseStoredJson } from '@shared/lib/parse-stored-json'

const SCHEMA = z.object({ mode: z.enum(['a', 'b']), size: z.number().max(100) })

describe('parseStoredJson', () => {
    test('스키마에 맞는 값을 읽고 모르는 칸은 버린다', () => {
        expect(parseStoredJson('{"mode":"a","size":25,"old":true}', SCHEMA)).toEqual({ mode: 'a', size: 25 })
    })

    test.each([null, undefined, '', '{', 'null', '[]', '{}', '{"mode":"c","size":10}', '{"mode":"a","size":101}'])('%p 는 null 이다', (value) => {
        expect(parseStoredJson(value, SCHEMA)).toBeNull()
    })

    test('거짓으로 보이는 값도 스키마에 맞으면 남긴다', () => {
        expect(parseStoredJson('0', z.number())).toBe(0)
        expect(parseStoredJson('false', z.boolean())).toBe(false)
    })
})
