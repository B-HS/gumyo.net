import { beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient, useMutation, useQuery } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { createActionFailure, unwrapActionResult } from '@shared/api/action-result'
import { ApiError } from '@shared/api/api-error'
import { toAuthApiError } from '@shared/gumyo/lib/to-auth-api-error'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'

const LOGIN_HREF = '/admin/login?next=%2Fadmin%2Fusers%3Fpage%3D2'
const SESSION = { user: { id: 'user-1', name: '홍길동', email: 'hong@example.com' } }

const { showError } = setUpFakeToast()
const respond = mock<() => Promise<Response>>()
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(respond) }))

const { useSessionEnd } = await import('@widgets/gumyo/session-end/use-session-end')

const assign = spyOn(window.location, 'assign')

const fail = (error: Error) => async () => {
    throw error
}

const renderFailingQueries = (errors: readonly Error[]) =>
    renderHook(
        () => {
            useSessionEnd('admin')
            useQuery({ queryKey: ['first'], queryFn: fail(errors[0] ?? new Error()), retry: false })
            useQuery({ queryKey: ['second'], queryFn: fail(errors[1] ?? new Error()), retry: false })
        },
        { wrapper: createQueryWrapper(new QueryClient()) },
    )

const runFailingMutation = (mutationFn: () => Promise<unknown>) => {
    const { result } = renderHook(
        () => {
            useSessionEnd('admin')
            return useMutation({ mutationFn })
        },
        { wrapper: createQueryWrapper(new QueryClient()) },
    )
    result.current.mutate()
    return waitFor(() => expect(result.current.isError).toBe(true))
}

beforeEach(() => {
    window.history.replaceState(null, '', '/admin/users?page=2')
    assign.mockReset()
    assign.mockImplementation(() => undefined)
    respond.mockReset()
    respond.mockImplementation(async () => Response.json(null))
})

describe('세션이 끝난 실패', () => {
    test('조회 두 개가 함께 실패해도 지금 주소를 가지고 한 번만 옮긴다', async () => {
        renderFailingQueries([new ApiError('UNAUTHORIZED'), new ApiError('UNAUTHORIZED')])

        await waitFor(() => expect(assign.mock.calls).toEqual([[LOGIN_HREF]]))
        expect(respond).toHaveBeenCalledTimes(1)
    })

    test.each([
        ['hub 요청', fail(new ApiError('UNAUTHORIZED'))],
        ['Server Action 의 결과', async () => unwrapActionResult(createActionFailure(new ApiError('UNAUTHORIZED')))],
        ['코드가 없는 인증 서버의 401', fail(toAuthApiError({ status: 401 }))],
    ])('변경이 실패하면 옮긴다: %s', async (_name, mutationFn) => {
        await runFailingMutation(mutationFn)

        await waitFor(() => expect(assign.mock.calls).toEqual([[LOGIN_HREF]]))
    })
})

describe('옮기지 않는 실패', () => {
    test.each([
        ['AI 자격증명', new ApiError('AI_CREDENTIALS_INVALID', undefined, { status: 401 })],
        ['권한', new ApiError('FORBIDDEN')],
        ['다른 오류', new Error('실패')],
    ])('%s 오류는 세션을 확인하지도 않는다', async (_name, error) => {
        await runFailingMutation(fail(error))

        expect(respond).not.toHaveBeenCalled()
        expect(assign).not.toHaveBeenCalled()
    })

    test.each([
        ['세션이 살아 있으면', async () => Response.json(SESSION)],
        ['세션을 확인하지 못하면', async () => Response.json({ message: 'failed' }, { status: 500 })],
        ['인증 서버에 닿지 못하면', fail(new TypeError('Failed to fetch'))],
    ])('%s 알리기만 한다', async (_name, answer) => {
        respond.mockImplementation(answer)
        await runFailingMutation(fail(new ApiError('UNAUTHORIZED')))

        await waitFor(() => expect(showError).toHaveBeenCalledTimes(1))
        expect(assign).not.toHaveBeenCalled()
    })
})
