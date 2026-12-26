import { expect, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@shared/api/api-error'
import { fetchQueryOrNotFound, isNotFoundError } from '@shared/rbms/query/fetch-query-or-not-found'

const run = async (answer: () => Promise<string>) => {
    const queryClient = new QueryClient()
    const result = await fetchQueryOrNotFound(queryClient, { queryKey: ['a'], queryFn: answer })
    return { result, cached: queryClient.getQueryData(['a']) }
}

const fail = (error: Error) => async () => {
    throw error
}

test('읽은 자료는 화면에 넘길 수 있게 남긴다', async () => {
    expect(await run(async () => '자료')).toEqual({ result: '자료', cached: '자료' })
})

test('없는 자료는 404 다', async () => {
    await expect(run(fail(new ApiError('IR_CHART_NOT_FOUND', undefined, { status: 404 })))).rejects.toMatchObject({
        digest: expect.stringContaining('404'),
    })
})

test('hub 를 읽지 못한 것은 404 가 아니다', async () => {
    expect(await run(fail(new ApiError('NETWORK')))).toEqual({ result: null, cached: undefined })
    expect(await run(fail(new ApiError('INTERNAL_ERROR')))).toEqual({ result: null, cached: undefined })
})

test('404 로 답한 것만 없는 자료다', () => {
    expect(isNotFoundError(new ApiError('IR_REPLAY_NOT_FOUND', undefined, { status: 404 }))).toBe(true)
    expect(isNotFoundError(new ApiError('NETWORK'))).toBe(false)
    expect(isNotFoundError(new Error('고장'))).toBe(false)
    expect(isNotFoundError(null)).toBe(false)
})

test('다른 오류는 그대로 던진다', async () => {
    await expect(run(fail(new Error('고장')))).rejects.toThrow('고장')
})
