import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { AppSidebarContext } from '@features/app-shell/use-app-sidebar'
import type { DocumentFilter } from '@features/rirekisyo/document-list/document-filter'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { LEAVE_REQUEST_EVENT } from '@shared/ui/request-leave'
import { createResumeSummary } from '@tests/support/create-japanese-resume'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const push = mock()
const closeMobile = mock()
let pathname = '/'
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push }), usePathname: () => pathname }))
setUpFakeToast()

const { DocumentNav } = await import('@widgets/rirekisyo/app-shell/document-nav.client')

const SIDEBAR = { isCollapsed: false, isMobile: false, labels: RIREKISYO_MESSAGES.shell.sidebar, toggle: mock(), openMobile: mock(), closeMobile }
const DOCUMENTS = [createResumeSummary(1, 'resume'), createResumeSummary(2, 'cv')]

const answer = ({ method }: HubCall) =>
    method === 'DELETE'
        ? createDataResponse({ success: true })
        : Response.json({ success: true, data: DOCUMENTS, pagination: { page: 1, limit: 50, total: 2, totalPages: 1 } })

const openNav = (filter: DocumentFilter = 'all') => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    return render(
        <TooltipProvider>
            <AppSidebarContext value={SIDEBAR}>
                <DocumentNav filter={filter} onFilterChange={() => undefined} />
            </AppSidebarContext>
        </TooltipProvider>,
        { wrapper: createQueryWrapper(client) },
    )
}

const deleteDocument = async (title: string) => {
    fireEvent.keyDown(await screen.findByRole('button', { name: `${title}のメニュー` }), { key: 'Enter' })
    await act(async () => fireEvent.click(await screen.findByRole('menuitem', { name: '削除' })))
    await screen.findByRole('alertdialog', { name: '削除確認' })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '削除' })))
}

beforeEach(() => {
    pathname = '/'
    push.mockClear()
    closeMobile.mockClear()
})

afterEach(() => mock.restore())

test('고른 종류의 문서만 보인다', async () => {
    stubHub(answer)
    openNav('cv')

    expect((await screen.findAllByRole('link')).map((link) => link.getAttribute('href'))).toEqual(['/resume/2'])
})

test('문서를 지우면 첫 화면으로 간다', async () => {
    const calls = stubHub(answer)
    openNav()
    await deleteDocument('시험 문서 2')

    await waitFor(() => expect(push).toHaveBeenCalledWith('/'))
    expect(calls.filter(({ method }) => method === 'DELETE').map(({ path }) => path)).toEqual(['/api/resume/2'])
    expect(closeMobile).toHaveBeenCalledTimes(1)
})

test.each([
    ['다른 문서를 고치는 중이면 먼저 묻는다', '/resume/1/edit', 0],
    ['지운 문서를 고치는 중이었으면 묻지 않는다', '/resume/2/edit', 1],
])('%s', async (_name, currentPath, pushCount) => {
    pathname = currentPath
    const block = mock((event: Event) => event.preventDefault())
    window.addEventListener(LEAVE_REQUEST_EVENT, block)
    stubHub(answer)
    openNav()
    await deleteDocument('시험 문서 2')

    await waitFor(() => expect(closeMobile).toHaveBeenCalledTimes(1))
    expect([push.mock.calls.length, block.mock.calls.length]).toEqual([pushCount, 1 - pushCount])
    window.removeEventListener(LEAVE_REQUEST_EVENT, block)
})

test('목록을 읽지 못하면 알리고 다시 읽는다', async () => {
    const respond = mock(answer).mockImplementationOnce(() => createErrorResponse(500, 'INTERNAL_ERROR', 'hub 의 문장'))
    stubHub(respond)
    openNav()

    await act(async () => fireEvent.click(await screen.findByRole('button', { name: '再試行' })))
    expect(await screen.findByRole('link', { name: /시험 문서 1/ })).toBeDefined()
})
