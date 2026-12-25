import { afterEach, beforeEach, describe, expect, type Mock, spyOn, test } from 'bun:test'
import { notFound, redirect } from 'next/navigation'
import { z } from 'zod'
import { ApiError } from '@shared/api/api-error'
import { runAction } from '@shared/api/run-action'

let consoleError: Mock<typeof console.error>

beforeEach(() => {
    consoleError = spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
    consoleError.mockRestore()
})

describe('runAction', () => {
    test('성공하면 data 를 담는다', async () => {
        expect(await runAction(async () => ({ id: 1 }))).toEqual({ success: true, data: { id: 1 } })
    })

    test('ApiError 의 코드, 문구, 상태, details 를 남긴다', async () => {
        const handler = () => Promise.reject(new ApiError('PRECONDITION_FAILED', 'error.staleResource', { details: { version: 2 } }))

        expect(await runAction(handler)).toStrictEqual({
            success: false,
            error: { code: 'PRECONDITION_FAILED', message: 'error.staleResource', status: 412, details: { version: 2 } },
        })
    })

    test('문구 없이 던진 오류는 코드가 문구다', async () => {
        const result = await runAction(() => Promise.reject(new ApiError('UNAUTHORIZED')))

        expect(result).toStrictEqual({ success: false, error: { code: 'UNAUTHORIZED', message: 'UNAUTHORIZED', status: 401 } })
    })

    test('입력 검사 오류는 첫 번째 문구가 그대로 온다', async () => {
        const schema = z.object({ title: z.string().min(1, 'error.titleRequired') })
        const result = await runAction(async () => schema.parse({ title: '' }))

        expect(result).toStrictEqual({ success: false, error: { code: 'VALIDATION_ERROR', message: 'error.titleRequired', status: 400 } })
    })

    test('알 수 없는 오류는 기록하고 INTERNAL_ERROR 로 바꾼다', async () => {
        const error = new Error('connect ECONNREFUSED')

        expect(await runAction(() => Promise.reject(error))).toStrictEqual({
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'INTERNAL_ERROR', status: 500 },
        })
        expect(consoleError.mock.calls[0]).toContain(error)
    })

    test('redirect 와 notFound 는 결과로 바꾸지 않는다', async () => {
        await expect(runAction(async () => redirect('/login'))).rejects.toMatchObject({ digest: expect.stringContaining('NEXT_REDIRECT') })
        await expect(runAction(async () => notFound())).rejects.toMatchObject({ digest: expect.stringContaining('404') })
        expect(consoleError).not.toHaveBeenCalled()
    })
})
