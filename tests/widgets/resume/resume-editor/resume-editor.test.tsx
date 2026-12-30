import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { WebResumeData } from '@entities/web-resume/web-resume.type'
import type { ActionResult } from '@shared/api/action-result'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { createWebResume } from '@tests/support/create-web-resume'
import { editText } from '@tests/support/edit-text'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

type SaveResult = ActionResult<{ success: true }>

const SAVED: SaveResult = { success: true, data: { success: true } }
const FORBIDDEN: SaveResult = { success: false, error: { code: 'FORBIDDEN', message: '접근 권한이 없습니다', status: 403 } }
const CONFLICT: SaveResult = { success: false, error: { code: 'RESUME_CONFLICT', message: '다른 곳에서 수정되었습니다', status: 409 } }
const ADMIN = { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null, role: 'admin' }

const navigation = await import('next/navigation')
const push = mock()
const updateWebResumeAction = mock<(input: WebResumeData & { revision?: string }) => Promise<SaveResult>>()

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push }) }))
mock.module('@entities/web-resume/web-resume.action', () => ({ updateWebResumeAction }))
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(async () => Response.json({ user: ADMIN })) }))

const { ResumeEditor } = await import('@widgets/resume/resume-editor/resume-editor')

notifyManager.setScheduler(queueMicrotask)

const { showSuccess, showError } = setUpFakeToast()

let queryClient: QueryClient

const createResume = (email: string) => {
    const resume = createWebResume()
    return { ...resume, profile: { ...resume.profile, email } }
}

const createResponse = (webResume: WebResumeData, revision = '1.1') => ({ webResume, updatedAt: '2026-01-01T00:00:00.000Z', revision })

const answerWith = (email: string) => stubHub(() => createDataResponse(createResponse(createResume(email))))

const setSession = (session: unknown) => act(async () => queryClient.setQueryData(QUERY_KEY.AUTH.SESSION, session))

const renderEditor = () =>
    render(
        <>
            <a href='/en' onClick={(event) => event.preventDefault()}>
                EN
            </a>
            <ResumeEditor lang='ko' />
        </>,
        { wrapper: createQueryWrapper(queryClient) },
    )

const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))
const getEmail = () => screen.getByRole('textbox', { name: '이메일' })
const hasButton = (name: string) => screen.queryByRole('button', { name }) !== null
const isAsked = () => screen.queryByRole('alertdialog', { name: '저장하지 않고 나갈까요?' }) !== null
const warnsBeforeUnload = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))

const startEditing = async () => {
    renderEditor()
    await press('이력서 편집')
    await waitFor(() => expect(hasButton('저장')).toBe(true))
}

const typeEmail = (value: string) =>
    act(() => {
        getEmail().focus()
        getEmail().textContent = value
        fireEvent.input(getEmail())
    })

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } })
    queryClient.setQueryData(QUERY_KEY.WEB_RESUME.DETAIL, createResponse(createResume('old@example.com')))
    queryClient.setQueryData(QUERY_KEY.AUTH.SESSION, { user: ADMIN, permissions: {} })
    updateWebResumeAction.mockReset()
    updateWebResumeAction.mockResolvedValue(SAVED)
    push.mockClear()
})

afterEach(() => mock.restore())

describe('편집 시작', () => {
    test('관리자가 아니면 편집 버튼이 없다', () => {
        queryClient.setQueryData(QUERY_KEY.AUTH.SESSION, { user: { ...ADMIN, role: 'user' }, permissions: {} })
        renderEditor()

        expect(hasButton('이력서 편집')).toBe(false)
    })

    test('받아 둔 값이 아니라 hub 의 최신 값에서 시작한다', async () => {
        answerWith('new@example.com')
        await startEditing()

        expect(getEmail().textContent).toBe('new@example.com')
    })

    test('최신 값을 받지 못하면 알리고 시작하지 않는다', async () => {
        stubHub(() => createErrorResponse(502, 'INTERNAL_ERROR', '서버 오류'))
        renderEditor()
        await press('이력서 편집')

        await waitFor(() => expect(showError.mock.calls).toEqual([['최신 이력서를 불러오지 못했습니다']]))
        expect([hasButton('저장'), hasButton('이력서 편집')]).toEqual([false, true])
    })
})

describe('저장', () => {
    test('고친 값을 보내고, 다시 받을 때까지 본문을 잠근 뒤 편집을 끝낸다', async () => {
        answerWith('old@example.com')
        await startEditing()
        editText('이메일', 'edited@example.com')
        mock.restore()
        const refetch = Promise.withResolvers<Response>()
        stubHub(() => refetch.promise)

        await press('저장')
        expect(updateWebResumeAction.mock.calls).toEqual([[{ ...createResume('edited@example.com'), revision: '1.1' }]])
        expect([hasButton('저장'), getEmail().closest('[inert]') !== null]).toEqual([true, true])

        await act(async () => refetch.resolve(createDataResponse(createResponse(createResume('edited@example.com')))))
        await waitFor(() => expect(hasButton('이력서 편집')).toBe(true))
        expect(screen.getByText('edited@example.com').closest('[inert]')).toBeNull()
        expect(showSuccess).toHaveBeenCalledTimes(1)
        expect(warnsBeforeUnload()).toBe(false)
    })

    test('편집 중에 로그인이 끊겨 거절되어도 버튼과 고친 값이 남는다', async () => {
        answerWith('old@example.com')
        updateWebResumeAction.mockResolvedValue(FORBIDDEN)
        await startEditing()
        editText('이메일', 'edited@example.com')
        await setSession(null)
        expect(hasButton('저장')).toBe(true)

        await press('저장')
        await waitFor(() => expect(showError.mock.calls).toEqual([['저장에 실패했습니다']]))
        expect([hasButton('저장'), hasButton('편집 취소')]).toEqual([true, true])
        expect(getEmail().textContent).toBe('edited@example.com')
        expect(getEmail().closest('[inert]')).toBeNull()
    })

    test('다른 곳에서 먼저 저장했으면 편집을 시작한 revision 이 거절되고 고친 값이 남는다', async () => {
        answerWith('old@example.com')
        updateWebResumeAction.mockImplementation(async ({ revision }) => (revision === '1.2' ? SAVED : CONFLICT))
        await startEditing()
        editText('이메일', 'edited@example.com')
        await act(async () => queryClient.setQueryData(QUERY_KEY.WEB_RESUME.DETAIL, createResponse(createResume('other@example.com'), '1.2')))

        await press('저장')
        await waitFor(() => expect(showError.mock.calls.map(([message]) => message)).toEqual(['다른 곳에서 먼저 저장했습니다']))
        expect(updateWebResumeAction.mock.calls.map(([{ revision }]) => revision)).toEqual(['1.1'])
        expect(showSuccess).not.toHaveBeenCalled()
        expect(hasButton('저장')).toBe(true)
        expect(getEmail().textContent).toBe('edited@example.com')
    })

    test('응답을 잃은 자기 저장과 부딪치면 이어서 저장하고, 다른 사람의 저장이면 충돌로 알린다', async () => {
        const stored = { email: 'old@example.com', revision: '1.1' }
        stubHub(() => createDataResponse(createResponse(createResume(stored.email), stored.revision)))
        updateWebResumeAction.mockImplementation(async ({ revision, profile }) => {
            if (revision !== stored.revision) return CONFLICT
            Object.assign(stored, { email: profile.email, revision: `${stored.revision}.1` })
            if (profile.email === 'lost@example.com') throw new TypeError('Failed to fetch')
            return SAVED
        })
        await startEditing()
        editText('이메일', 'lost@example.com')
        await press('저장')
        await waitFor(() => expect(showError.mock.calls).toEqual([['저장에 실패했습니다']]))

        editText('이메일', 'next@example.com')
        await press('저장')
        await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(1))
        expect([stored.email, showError.mock.calls.length]).toEqual(['next@example.com', 1])

        await press('이력서 편집')
        await waitFor(() => expect(hasButton('저장')).toBe(true))
        editText('이메일', 'lost@example.com')
        await press('저장')
        await waitFor(() => expect(showError).toHaveBeenCalledTimes(2))
        Object.assign(stored, { email: 'other@example.com', revision: '9.1' })
        await press('저장')
        await waitFor(() => expect(showError.mock.lastCall?.[0]).toBe('다른 곳에서 먼저 저장했습니다'))
        expect(stored.email).toBe('other@example.com')
    })

    test('틀린 칸의 이름을 알리고 보내지 않는다', async () => {
        answerWith('old@example.com')
        await startEditing()
        const names = ['이메일', 'GitHub 주소', '블로그 주소', '회사 1 프로젝트 1 주소', '개인 작업 프로젝트 1 주소']
        for (const name of names) editText(name, 'example')
        await press('저장')

        expect(showError.mock.calls).toEqual([['이메일과 주소를 확인해 주세요', { description: names.join(', ') }]])
        expect(updateWebResumeAction).not.toHaveBeenCalled()
        expect(getEmail().textContent).toBe('example')
    })
})

describe('떠날 때', () => {
    test('고친 것이 있으면 언어 링크에서 묻고, 계속 편집하면 값이 남는다', async () => {
        answerWith('old@example.com')
        await startEditing()
        fireEvent.click(screen.getByRole('link', { name: 'EN' }))
        expect(isAsked()).toBe(false)

        editText('이메일', 'edited@example.com')
        fireEvent.click(screen.getByRole('link', { name: 'EN' }))
        expect(isAsked()).toBe(true)

        await press('계속 편집')
        expect(isAsked()).toBe(false)
        expect(push).not.toHaveBeenCalled()
        expect(getEmail().textContent).toBe('edited@example.com')
    })

    test('초점을 빼지 않고 쓰는 중에도 새로고침을 막고, 되돌리고 초점을 빼면 막지 않는다', async () => {
        answerWith('old@example.com')
        await startEditing()
        expect(warnsBeforeUnload()).toBe(false)

        typeEmail('typing@example.com')
        expect(warnsBeforeUnload()).toBe(true)

        typeEmail('old@example.com')
        act(() => getEmail().blur())
        expect(warnsBeforeUnload()).toBe(false)
    })

    test('편집을 취소하면 고친 값을 버리고 막지 않는다', async () => {
        answerWith('old@example.com')
        await startEditing()
        editText('이메일', 'edited@example.com')
        expect(warnsBeforeUnload()).toBe(true)

        await press('편집 취소')
        expect(warnsBeforeUnload()).toBe(false)
        expect(screen.queryByText('edited@example.com')).toBeNull()
        expect(screen.queryByText('old@example.com')).not.toBeNull()
    })
})
