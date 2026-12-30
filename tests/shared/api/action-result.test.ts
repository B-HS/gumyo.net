import { describe, expect, test } from 'bun:test'
import { redirect } from 'next/navigation'
import { type ActionResult, callServerAction, createActionFailure, runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { createSuccessBody } from '@shared/api/api-envelope'
import { ApiError } from '@shared/api/api-error'

describe('runServerAction', () => {
    test('action 의 결과를 그대로 돌려준다', async () => {
        const failure = createActionFailure(new ApiError('CONFLICT', '충돌'))

        expect(await runServerAction(async () => createSuccessBody(1))).toEqual({ success: true, data: 1 })
        expect(await runServerAction(async (): Promise<ActionResult<number>> => failure)).toBe(failure)
    })

    test('호출이 실패하면 NETWORK 결과로 바꾼다', async () => {
        const result = await runServerAction(() => Promise.reject(new TypeError('Failed to fetch')))

        expect(result).toEqual({ success: false, error: { code: 'NETWORK', message: 'NETWORK', status: 0 } })
    })

    test('action 이 시작한 이동은 다시 던진다', async () => {
        await expect(runServerAction(async () => redirect('/login'))).rejects.toMatchObject({ digest: expect.stringContaining('NEXT_REDIRECT') })
    })
})

describe('unwrapActionResult', () => {
    test('성공이면 data 를 돌려준다', () => {
        expect(unwrapActionResult(createSuccessBody({ id: 1 }))).toEqual({ id: 1 })
    })

    test('실패면 코드, 문구, 상태, details 가 있는 ApiError 를 던진다', () => {
        const details = { existing: { id: 3 } }
        const failure = createActionFailure(new ApiError('BLOG_POST_CONFLICT', '이미 고쳤다', { status: 409, details }))

        expect(() => unwrapActionResult(failure)).toThrow(ApiError)
        expect(() => unwrapActionResult(failure)).toThrow(
            expect.objectContaining({ code: 'BLOG_POST_CONFLICT', message: '이미 고쳤다', status: 409, details }),
        )
    })
})

test('callServerAction 은 data 를 돌려주고, 거절과 끊긴 호출을 ApiError 로 던진다', async () => {
    const refuse = async (): Promise<ActionResult<number>> => createActionFailure(new ApiError('CONFLICT', '충돌'))

    expect(await callServerAction(async () => createSuccessBody(1))).toBe(1)
    await expect(callServerAction(refuse)).rejects.toMatchObject({ code: 'CONFLICT', message: '충돌' })
    await expect(callServerAction(() => Promise.reject(new TypeError('Failed to fetch')))).rejects.toMatchObject({ code: 'NETWORK' })
})
