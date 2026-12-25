import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, onlineManager, QueryClient } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ActionResult } from '@shared/api/action-result'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createWebResume } from '@tests/support/create-web-resume'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const updateWebResumeAction = mock(async (): Promise<ActionResult<{ success: true }>> => ({ success: true, data: { success: true } }))

mock.module('@entities/web-resume/web-resume.action', () => ({ updateWebResumeAction }))

const { useGetWebResume, useUpdateWebResume } = await import('@entities/web-resume/web-resume.query')
const { webResumeQueryOptions } = await import('@entities/web-resume/web-resume.api')

notifyManager.setScheduler(queueMicrotask)

const { showSuccess, showError } = setUpFakeToast()

const createResponse = (updatedAt: string) => ({ webResume: createWebResume(), updatedAt })

let queryClient: QueryClient

const renderResume = () =>
    renderHook(() => ({ resume: useGetWebResume(), update: useUpdateWebResume() }), { wrapper: createQueryWrapper(queryClient) }).result

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
    updateWebResumeAction.mockClear()
})

afterEach(() => {
    mock.restore()
    onlineManager.setOnline(true)
})

test('서버가 넘긴 함수로 채운 값을 브라우저의 hook 이 그대로 쓴다', async () => {
    const calls = stubHub(() => createDataResponse(null))
    await queryClient.fetchQuery(webResumeQueryOptions(async () => createResponse('server')))

    expect(renderResume().current.resume.data.updatedAt).toBe('server')
    expect(calls).toEqual([])
})

test('브라우저는 hub 의 공개 주소를 바로 부른다', async () => {
    const calls = stubHub(() => createDataResponse(createResponse('browser')))

    expect((await queryClient.fetchQuery(webResumeQueryOptions())).updatedAt).toBe('browser')
    expect(calls.map(({ method, path }) => [method, path])).toEqual([['GET', '/api/resume/public/web']])
})

describe('저장', () => {
    test('새 값을 다시 받은 뒤에 성공을 알리고 편집을 끝내게 한다', async () => {
        const refetch = Promise.withResolvers<Response>()
        stubHub(() => refetch.promise)
        queryClient.setQueryData(QUERY_KEY.WEB_RESUME.DETAIL, createResponse('old'))
        queryClient.setQueryData(QUERY_KEY.AUTH.SESSION, null)
        const result = renderResume()
        const finishEditing = mock()

        await act(async () => result.current.update.mutate({ webResume: createWebResume() }, { onSuccess: finishEditing }))
        expect(result.current.update.isPending).toBe(true)
        expect([showSuccess, finishEditing].map(({ mock: { calls } }) => calls.length)).toEqual([0, 0])

        await act(async () => refetch.resolve(createDataResponse(createResponse('new'))))
        await waitFor(() => expect(finishEditing).toHaveBeenCalledTimes(1))
        expect(result.current.resume.data.updatedAt).toBe('new')
        expect(queryClient.getQueryState(QUERY_KEY.AUTH.SESSION)?.isInvalidated).toBe(false)
        expect(showSuccess.mock.calls).toEqual([['이력서가 저장되었습니다']])
    })

    test('다시 받기가 실패해도 저장한 값이 화면에 남아 다음 편집이 이전 값에서 시작하지 않는다', async () => {
        const calls = stubHub(() => createErrorResponse(502, 'INTERNAL_ERROR', '서버 오류'))
        const old = createResponse('old')
        const edited = createWebResume({ profile: { ...old.webResume.profile, email: 'edited@example.com' } })
        queryClient.setQueryData(QUERY_KEY.WEB_RESUME.DETAIL, old)
        const result = renderResume()

        await act(() => result.current.update.mutateAsync({ webResume: edited }))
        expect(calls.map(({ method, path }) => [method, path])).toEqual([['GET', '/api/resume/public/web']])
        expect(result.current.resume.data).toEqual({ webResume: edited, updatedAt: 'old' })
        expect(showSuccess.mock.calls).toEqual([['이력서가 저장되었습니다']])
    })

    test('hub 가 거절하면 알리고 받아 둔 값을 남긴다', async () => {
        updateWebResumeAction.mockResolvedValueOnce({ success: false, error: { code: 'FORBIDDEN', message: '접근 권한이 없습니다', status: 403 } })
        const calls = stubHub(() => createDataResponse(createResponse('new')))
        queryClient.setQueryData(QUERY_KEY.WEB_RESUME.DETAIL, createResponse('old'))
        const result = renderResume()

        await act(async () => result.current.update.mutate({ webResume: createWebResume() }))
        await waitFor(() => expect(result.current.update.error).toMatchObject({ code: 'FORBIDDEN', status: 403 }))
        expect(showError.mock.calls).toEqual([['저장에 실패했습니다']])
        expect(calls).toEqual([])
        expect(result.current.resume.data.updatedAt).toBe('old')
    })

    test('연결이 끊긴 상태에서 저장해도 기다리지 않고 실패로 끝난다', async () => {
        updateWebResumeAction.mockRejectedValueOnce(new TypeError('Failed to fetch'))
        queryClient.setQueryData(QUERY_KEY.WEB_RESUME.DETAIL, createResponse('old'))
        const result = renderResume()

        onlineManager.setOnline(false)
        await act(async () => result.current.update.mutate({ webResume: createWebResume() }))
        await waitFor(() => expect(result.current.update.isPending).toBe(false))
        expect(result.current.update.error).toMatchObject({ code: 'NETWORK' })
        expect(showError).toHaveBeenCalledTimes(1)
    })
})

test('조회 옵션 파일은 서버 전용 파일을 가져오지 않는다', async () => {
    const source = await Bun.file(new URL('../../../src/entities/web-resume/web-resume.api.ts', import.meta.url)).text()

    expect(source).not.toContain('web-resume.server')
    expect(source).not.toContain('use client')
})
