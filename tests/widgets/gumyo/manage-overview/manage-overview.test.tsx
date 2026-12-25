import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { MyOverview } from '@entities/gumyo/my-overview/my-overview.schema'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({ usePathname: () => '/manage', useRouter: () => ({ push: mock(), replace: mock() }) }))

const { ManageOverview } = await import('@widgets/gumyo/manage-overview/manage-overview.client')

const EMPTY_OVERVIEW: MyOverview = {
    services: { ai: { isConfigured: false }, spotify: { isConfigured: false }, googleMail: { isConfigured: false } },
    ai: [],
    mail: [],
    drive: { used: 0, total: 1024 ** 3 },
    counts: {
        apiTokens: 0,
        weatherKeys: 0,
        spotifyKeys: 0,
        widgetTokens: 0,
        spotifyAccounts: 0,
        events: 0,
        calendarGroups: 0,
        folders: 0,
        assets: 0,
        resumes: 0,
    },
    expiring: [],
}

const renderOverview = () =>
    render(
        <TooltipProvider>
            <ManageOverview user={{ name: '홍길동', email: 'member@example.com', role: 'editor' }} timezone='Asia/Seoul' />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )

const getServiceRow = (name: string) => {
    const row = within(screen.getByRole('list', { name: '서비스' }))
        .getByText(name)
        .closest('li')
    if (row === null) throw new Error(`${name} 행이 없다`)
    return within(row)
}

afterEach(() => mock.restore())

test('연결이 하나도 없는 사용자에게 신원과 다음에 할 일을 보인다', async () => {
    stubHub(() => createDataResponse(EMPTY_OVERVIEW))
    renderOverview()

    expect(await screen.findByText('확인할 것이 없습니다.')).toBeDefined()
    for (const text of ['홍길동', 'member@example.com', '편집자', 'Asia/Seoul']) expect(screen.getByText(text)).toBeDefined()
    expect(getServiceRow('메일').getByRole('link', { name: '메일 계정 연결' }).getAttribute('href')).toBe('/manage/mail/accounts')
    for (const name of ['Spotify', 'AI']) {
        expect(getServiceRow(name).getByText('아직 쓸 수 없습니다.')).toBeDefined()
        expect(getServiceRow(name).queryByRole('link')).toBeNull()
    }
    expect(screen.getByRole('link', { name: '위젯 토큰 0개 보기' }).getAttribute('href')).toBe('/manage/keys?kind=widget')
})

test('끊긴 연결을 연결됨으로 세지 않는다', async () => {
    stubHub(() =>
        createDataResponse({
            ...EMPTY_OVERVIEW,
            services: { ...EMPTY_OVERVIEW.services, ai: { isConfigured: true } },
            ai: [
                { id: 1, provider: 'codex', status: 'active', statusDetail: null },
                { id: 2, provider: 'anthropic', status: 'reauth_required', statusDetail: null },
            ],
            mail: [{ id: 7, email: 'failed@example.com', isActive: true, lastSyncAt: null, lastSyncStatus: 'error' }],
        }),
    )
    renderOverview()

    const attention = within(await screen.findByRole('list', { name: '확인할 연결' }))
    expect(attention.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/manage/connections/ai', '/manage/mail/accounts/7'])
    expect(getServiceRow('AI').getByText('연결됨 1개 · 끊김 1개')).toBeDefined()
    for (const name of ['AI', '메일']) expect(getServiceRow(name).queryByText('연결됨')).toBeNull()
})

test('읽지 못하면 다시 시도할 수 있다', async () => {
    let isDown = true
    stubHub(() => (isDown ? createErrorResponse(500, 'INTERNAL', 'down') : createDataResponse(EMPTY_OVERVIEW)))
    renderOverview()

    const retry = await screen.findByRole('button', { name: '다시 시도' })
    isDown = false
    fireEvent.click(retry)
    expect(await screen.findByText('확인할 것이 없습니다.')).toBeDefined()
})
