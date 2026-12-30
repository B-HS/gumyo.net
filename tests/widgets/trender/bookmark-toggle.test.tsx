import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { ComponentProps } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { Marks } from '@entities/trender/mark/mark.schema'
import { createTestQueryClient } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const readSession = mock<() => Promise<Response>>()

mock.module('next/navigation', () => ({ ...navigation, usePathname: () => '/sites/trender/article/1' }))
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(readSession) }))

const { showError } = setUpFakeToast()
const { BookmarkToggle } = await import('@widgets/trender/bookmark-toggle/bookmark-toggle.client')

notifyManager.setScheduler(queueMicrotask)

const USER = { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null, role: 'user' }
const NO_MARKS: Marks = { viewedArticleIds: [], bookmarkedArticleIds: [], bookmarkedReportIds: [] }
const ROW_NAME = '새 모델 북마크'

const signIn = () => readSession.mockImplementation(async () => Response.json({ user: USER }))
const isMarksCall = ({ path }: HubCall) => path.startsWith('/api/trender/marks')

const renderToggle = (props: Partial<ComponentProps<typeof BookmarkToggle>> = {}) =>
    render(
        <QueryClientProvider client={createTestQueryClient()}>
            <TooltipProvider>
                <BookmarkToggle target={{ type: 'article', id: 1 }} markTargets={{ articleIds: [1, 2] }} rowTitle='새 모델' {...props} />
            </TooltipProvider>
        </QueryClientProvider>,
    )

const getPlaceholder = () => document.querySelector('[data-slot=bookmark-placeholder]')
const isPressed = (element: HTMLElement) => element.getAttribute('aria-pressed')

beforeEach(() => {
    readSession.mockReset()
    readSession.mockImplementation(async () => Response.json(null))
})

afterEach(() => {
    mock.restore()
})

describe('비로그인', () => {
    test('목록에는 초점이 멈추지 않는 자리표시만 있고 hub 를 부르지 않는다', async () => {
        const calls = stubHub(() => createDataResponse(NO_MARKS))
        renderToggle()
        await act(async () => undefined)

        expect(getPlaceholder()?.getAttribute('aria-hidden')).toBe('true')
        expect([screen.queryByRole('button'), screen.queryByRole('link')]).toEqual([null, null])
        expect(calls).toEqual([])
    })

    test('제목 막대에는 보던 글로 돌아오는 로그인 링크가 있다', async () => {
        renderToggle({ rowTitle: undefined })
        expect(getPlaceholder()).not.toBeNull()

        const link = await screen.findByRole('link', { name: '로그인하고 북마크' })
        expect(link.getAttribute('href')).toBe('/login?next=%2Farticle%2F1')
    })
})

describe('로그인', () => {
    beforeEach(signIn)

    test('표시를 받기 전에는 자리표시이고 받은 뒤에 눌림 상태를 보인다', async () => {
        const marks = Promise.withResolvers<Response>()
        const calls = stubHub(() => marks.promise)
        renderToggle()
        await waitFor(() => expect(calls).toHaveLength(1))
        expect([getPlaceholder() === null, screen.queryByRole('button')]).toEqual([false, null])

        await act(async () => marks.resolve(createDataResponse({ ...NO_MARKS, bookmarkedArticleIds: [1] })))
        expect(isPressed(await screen.findByRole('button', { name: ROW_NAME }))).toBe('true')
    })

    test('표시를 받지 못하면 꺼진 버튼으로 보이지 않는다', async () => {
        const calls = stubHub(() => createErrorResponse(500, 'INTERNAL_ERROR', '오류'))
        renderToggle()
        await waitFor(() => expect(calls).toHaveLength(1))
        await act(async () => undefined)

        expect([getPlaceholder() === null, screen.queryByRole('button')]).toEqual([false, null])
    })

    test('북마크 목록처럼 이미 아는 상태는 표시를 받기 전에도 보인다', async () => {
        stubHub(() => new Promise<Response>(() => undefined))
        renderToggle({ isBookmarkedByDefault: true })

        expect(isPressed(await screen.findByRole('button', { name: ROW_NAME }))).toBe('true')
    })

    test('리포트는 리포트의 표시를 보고 리포트 주소로 보낸다', async () => {
        const calls = stubHub((call) =>
            isMarksCall(call) ? createDataResponse({ ...NO_MARKS, bookmarkedReportIds: [1] }) : createDataResponse({ bookmarked: false }),
        )
        renderToggle({ target: { type: 'report', id: 1 }, markTargets: { reportIds: [1] } })
        fireEvent.click(await screen.findByRole('button', { name: ROW_NAME }))

        await waitFor(() =>
            expect(calls.filter((call) => !isMarksCall(call)).map(({ method, path }) => [method, path])).toEqual([
                ['DELETE', '/api/trender/reports/1/bookmark'],
            ]),
        )
    })

    test('누르면 응답을 기다리지 않고 켜지고, 실패하면 되돌리고 알린다', async () => {
        const saved = Promise.withResolvers<Response>()
        stubHub((call) => (isMarksCall(call) ? createDataResponse(NO_MARKS) : saved.promise))
        renderToggle()
        const button = await screen.findByRole('button', { name: ROW_NAME })
        await act(async () => fireEvent.click(button))
        expect(isPressed(button)).toBe('true')

        await act(async () => saved.resolve(createErrorResponse(500, 'INTERNAL_ERROR', '오류')))
        await waitFor(() => expect(isPressed(button)).toBe('false'))
        expect(showError).toHaveBeenCalledWith('북마크 처리에 실패했습니다')
    })
})
