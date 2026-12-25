import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/ai/providers',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))
const toast = setUpFakeToast()

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { aiConnectionListQuerySchema } = await import('@entities/gumyo/ai-admin/ai-admin.schema')
const { AiConnectionList } = await import('@widgets/gumyo/ai-admin/ai-connection-list.client')

const TIME = '2026-12-25T01:00:00.000Z'
const ACTIVE = {
    id: 1,
    userId: 'user-1',
    userEmail: 'member@example.com',
    provider: 'anthropic',
    authType: 'apikey',
    status: 'active',
    statusDetail: null,
    displayName: '개인',
    lastUsedAt: null,
    lastRefreshedAt: null,
    modelsFetchedAt: TIME,
    createdAt: TIME,
    updatedAt: TIME,
}
const EXPIRED = {
    ...ACTIVE,
    id: 2,
    provider: 'codex',
    authType: 'oauth',
    status: 'reauth_required',
    statusDetail: 'refresh token expired',
    displayName: '만료',
}
const PAUSED = { ...ACTIVE, id: 3, status: 'disabled', displayName: '중지' }
const PAUSED_EXPIRED = { ...EXPIRED, id: 4, status: 'disabled', displayName: '중지와 만료' }
const ALL_PERMISSIONS = { canWrite: true, canDelete: true, canListUsers: false, canOpenUsers: false }
const REAUTH_TOTAL = 2

const respond = ({ method, path }: HubCall) => {
    if (method === 'PATCH') return createDataResponse(ACTIVE)
    if (method === 'DELETE') return createDataResponse({ deleted: true })

    const isCount = new URLSearchParams(path.split('?')[1]).get('limit') === '1'
    const data = isCount ? [EXPIRED] : [ACTIVE, EXPIRED, PAUSED, PAUSED_EXPIRED]
    return Response.json({ success: true, data, pagination: { page: 1, limit: 20, total: isCount ? REAUTH_TOTAL : data.length, totalPages: 1 } })
}

const openList = async (search = '', permissions = ALL_PERMISSIONS, answer = respond) => {
    const calls = stubHub(answer)
    render(
        <TooltipProvider>
            <AiConnectionList query={parseListQuery(aiConnectionListQuerySchema, search)} {...permissions} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    await screen.findByText(ACTIVE.displayName)
    return calls
}

const openMenu = async (name: string) => {
    fireEvent.keyDown(screen.getByRole('button', { name: `member@example.com ${name} 메뉴` }), { key: 'Enter' })
    return screen.findByRole('menu')
}

const press = (name: string) => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name }))

const getChanges = (calls: HubCall[]) => calls.filter(({ method }) => method !== 'GET').map(({ method, path, body }) => [method, path, body])

afterEach(() => mock.restore())

test('다시 로그인해야 하는 수는 따로 세고, 누르면 다른 조건 없이 그 상태만 본다', async () => {
    const calls = await openList('q=member&provider=anthropic&status=active&userId=user-1')

    const link = await screen.findByRole('link', { name: '다시 로그인해야 하는 연결 2개' })
    expect(link.getAttribute('href')).toBe('/admin/ai/providers?status=reauth_required')
    expect(calls.map(({ path }) => path).toSorted()).toEqual([
        '/api/ai/admin/providers?q=member&userId=user-1&provider=anthropic&status=active&page=1',
        '/api/ai/admin/providers?status=reauth_required&limit=1',
    ])
    expect(['검색어', '제공자', '상태', '사용자'].every((name) => screen.getByRole('link', { name: `${name} 조건 빼기` }))).toBe(true)
})

test('사용 중지는 본인이 다시 켤 수 있다고 알린 뒤에만 보낸다', async () => {
    const calls = await openList()

    fireEvent.click(within(await openMenu('개인')).getByRole('menuitem', { name: '사용 중지' }))
    expect(screen.getByRole('alertdialog').textContent).toContain('본인이 다시 켤 수 있습니다.')
    press('취소')
    await waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe('member@example.com 개인 메뉴'))
    expect(getChanges(calls)).toEqual([])

    fireEvent.click(within(await openMenu('개인')).getByRole('menuitem', { name: '사용 중지' }))
    press('사용 중지')
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
    expect(getChanges(calls)).toEqual([['PATCH', '/api/ai/admin/providers/1', { status: 'disabled' }]])
})

test('중지된 연결은 바로 재개하고, 다시 로그인해야 하는 연결은 중지된 뒤에도 재개를 막고 이유를 보인다', async () => {
    const calls = await openList()

    for (const name of ['만료', '중지와 만료']) {
        const menu = await openMenu(name)
        expect(menu.textContent).toContain('사용자가 다시 연결해야 합니다.')
        const resume = within(menu).getByRole('menuitem', { name: '재개' })
        expect(resume.getAttribute('aria-disabled')).toBe('true')
        fireEvent.click(resume)
        fireEvent.keyDown(menu, { key: 'Escape' })
        await waitFor(() => expect(screen.queryByRole('menu') === null).toBe(true))
    }
    expect(getChanges(calls)).toEqual([])

    fireEvent.click(within(await openMenu('중지')).getByRole('menuitem', { name: '재개' }))
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('다시 사용하게 했습니다.'))
    expect(getChanges(calls)).toEqual([['PATCH', '/api/ai/admin/providers/3', { status: 'active' }]])
})

test('재개가 409 로 거절되면 같은 이유를 알리고 목록을 다시 읽는다', async () => {
    const calls = await openList('', ALL_PERMISSIONS, (call) =>
        call.method === 'PATCH' ? createErrorResponse(409, 'AI_PROVIDER_NEEDS_REAUTH', 'reauth') : respond(call),
    )
    const readCount = calls.length

    fireEvent.click(within(await openMenu('중지')).getByRole('menuitem', { name: '재개' }))
    await waitFor(() => expect(toast.showError).toHaveBeenCalledWith('사용자가 다시 연결해야 합니다.'))
    await waitFor(() => expect(calls.length).toBeGreaterThan(readCount + 1))
})

test('삭제는 대화가 남는다고 알리고, 확인한 뒤에만 그 연결을 지운다', async () => {
    const calls = await openList()

    fireEvent.click(within(await openMenu('만료')).getByRole('menuitem', { name: '삭제' }))
    expect(screen.getByRole('alertdialog').textContent).toContain('대화는 남지만 사용자가 다시 연결해야 쓸 수 있습니다.')
    expect(getChanges(calls)).toEqual([])

    press('삭제')
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
    expect(getChanges(calls)).toEqual([['DELETE', '/api/ai/admin/providers/2', undefined]])
})

test('실패한 삭제는 창을 열어 두고, 이미 없는 연결이면 닫는다', async () => {
    const statuses = [500, 404]
    await openList('', ALL_PERMISSIONS, (call) =>
        call.method === 'DELETE' ? createErrorResponse(statuses.shift() ?? 500, 'FAILED', 'failed') : respond(call),
    )

    fireEvent.click(within(await openMenu('개인')).getByRole('menuitem', { name: '삭제' }))
    press('삭제')
    await waitFor(() => expect(toast.showError).toHaveBeenCalledWith('삭제하지 못했습니다.'))
    await waitFor(() => expect(within(screen.getByRole('alertdialog')).getByRole('button', { name: '삭제' }).hasAttribute('aria-busy')).toBe(false))

    press('삭제')
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
    expect(toast.showSuccess).not.toHaveBeenCalled()
})

test('권한이 없는 동작은 메뉴에 없고, 둘 다 없으면 메뉴도 없다', async () => {
    await openList('', { ...ALL_PERMISSIONS, canWrite: false })
    expect(
        within(await openMenu('만료'))
            .getAllByRole('menuitem')
            .map(({ textContent }) => textContent),
    ).toEqual(['삭제'])
})

test('읽기만 할 수 있으면 메뉴가 없고, 빠른 보기에 상태 설명과 인증 방식이 있다', async () => {
    await openList('', { ...ALL_PERMISSIONS, canWrite: false, canDelete: false })

    expect(screen.queryAllByRole('button', { name: /메뉴$/ })).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: 'member@example.com 만료 빠른 보기' }))
    const text = (await screen.findByRole('dialog')).textContent
    expect(['refresh token expired', 'OAuth', '모델 갱신'].every((part) => text.includes(part))).toBe(true)
})
