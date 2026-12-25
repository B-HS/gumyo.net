import { afterAll, beforeEach, describe, expect, it, spyOn } from 'bun:test'
import { useQueryClient } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { ApiError } from '@shared/api/api-error'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'

const RECENT_KEY = 'mail-recent-searches'
const SESSION_EXPIRED = new ApiError('UNAUTHORIZED', '인증이 필요합니다', { status: 401 })
const VALIDATION_REASON = '내부 네트워크 주소는 사용할 수 없습니다'

const { showError } = setUpFakeToast()
const { useRequestFailures } = await import('@shared/mail/hooks/use-request-failures')

const replaceSpy = spyOn(window.location, 'replace').mockImplementation(() => undefined)

const renderFailures = () => {
    const { result } = renderHook(
        () => {
            useRequestFailures()
            return useQueryClient()
        },
        { wrapper: createMailWrapper() },
    )
    const queryClient = result.current

    return {
        failQuery: (key: string, error: Error) =>
            queryClient.fetchQuery({ queryKey: [key], queryFn: () => Promise.reject(error) }).catch(() => undefined),
        failMutation: (error: Error, suppressErrorToast = false) =>
            queryClient
                .getMutationCache()
                .build(queryClient, { mutationFn: () => Promise.reject(error), meta: { suppressErrorToast } })
                .execute(undefined)
                .catch(() => undefined),
    }
}

beforeEach(() => {
    replaceSpy.mockClear()
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(['secret term']))
})

afterAll(() => replaceSpy.mockRestore())

describe('useRequestFailures', () => {
    it('조회가 여럿 만료로 실패해도 기록을 지우고 로그인 화면으로 한 번만 보낸다', async () => {
        const { failQuery } = renderFailures()

        await Promise.all([failQuery('a', SESSION_EXPIRED), failQuery('b', SESSION_EXPIRED)])

        await waitFor(() => expect(replaceSpy.mock.calls).toEqual([['/en/login']]))
        expect(window.localStorage.getItem(RECENT_KEY)).toBeNull()
    })

    it('토스트를 끈 변경도 만료면 로그인 화면으로 보내고 토스트는 띄우지 않는다', async () => {
        await renderFailures().failMutation(SESSION_EXPIRED, true)

        await waitFor(() => expect(replaceSpy.mock.calls).toEqual([['/en/login']]))
        expect(window.localStorage.getItem(RECENT_KEY)).toBeNull()
        expect(showError).not.toHaveBeenCalled()
    })

    it('메일 계정의 비밀번호가 틀린 401 은 세션을 끝내지 않고 이유를 보여 준다', async () => {
        await renderFailures().failMutation(new ApiError('MAIL_CREDENTIALS_INVALID', 'credentials invalid', { status: 401 }))

        await waitFor(() => expect(showError.mock.calls).toEqual([['credentials invalid']]))
        expect(replaceSpy).not.toHaveBeenCalled()
        expect(window.localStorage.getItem(RECENT_KEY)).not.toBeNull()
    })

    it('검증 오류는 번역된 제목과 서버가 준 이유를 함께 보여 준다', async () => {
        await renderFailures().failMutation(new ApiError('VALIDATION_ERROR', VALIDATION_REASON))

        await waitFor(() => expect(showError.mock.calls).toEqual([['Some input is invalid', { description: VALIDATION_REASON }]]))
    })

    it('설명이 없는 실패는 공통 문구로 알리고, 토스트를 끈 변경은 알리지 않는다', async () => {
        const { failMutation } = renderFailures()

        await failMutation(new ApiError('INTERNAL_ERROR'), true)
        await failMutation(new ApiError('INTERNAL_ERROR'))

        await waitFor(() => expect(showError.mock.calls).toEqual([['Something went wrong']]))
    })
})
