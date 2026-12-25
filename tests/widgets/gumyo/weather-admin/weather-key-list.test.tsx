import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { ComponentProps } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/weather/keys',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))
const toast = setUpFakeToast()

const { weatherKeyListQuerySchema } = await import('@entities/gumyo/weather/weather.schema')
const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { WeatherKeyList } = await import('@widgets/gumyo/weather-admin/weather-key-list.client')

const KEY = {
    id: 3,
    name: '거실 화면',
    dailyLimit: 1000,
    todayUsage: 799,
    expiresAt: null,
    lastUsedAt: null,
    createdAt: '2026-12-25T00:30:00.000Z',
    userId: 'u1',
    userEmail: 'kim@example.com',
}
const KEYS = [KEY, { ...KEY, id: 4, name: '현관', todayUsage: 800 }, { ...KEY, id: 5, name: null, todayUsage: 1000 }]
const MENU = 'kim@example.com 거실 화면 메뉴'

const openList = async (search = '', props: Partial<ComponentProps<typeof WeatherKeyList>> = {}, change?: (call: HubCall) => Response) => {
    const calls = stubHub((call) =>
        call.method !== 'GET' && change
            ? change(call)
            : Response.json({ success: true, data: KEYS, pagination: { page: 1, limit: 20, total: 3, totalPages: 1 } }),
    )
    render(
        <TooltipProvider>
            <WeatherKeyList query={parseListQuery(weatherKeyListQuerySchema, search)} canWrite canDelete canOpenUsers {...props} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    await screen.findByText(KEY.name)
    return calls
}

const openMenu = () => fireEvent.keyDown(screen.getByRole('button', { name: MENU }), { key: 'Enter' })
const choose = (name: string) => {
    openMenu()
    fireEvent.click(screen.getByRole('menuitem', { name }))
}
const getChanges = (calls: readonly HubCall[]) =>
    calls.filter(({ method }) => method !== 'GET').map(({ method, path, body }) => ({ method, path, body }))

beforeEach(() => void mock.restore())
afterEach(cleanup)

test('주소의 검색과 정렬로 읽고, 사용량은 80% 부터 경고, 100% 부터 위험이다', async () => {
    const calls = await openList('q=kim&sort=usage&order=desc')

    const search = new URLSearchParams(calls[0].path.split('?')[1])
    expect(['q', 'sort', 'order'].map((name) => search.get(name))).toEqual(['kim', 'usage', 'desc'])

    const bars = screen.getAllByRole('progressbar').map(({ className }) => className)
    expect(bars.map((name) => ['bg-warning', 'bg-destructive'].filter((tone) => name.includes(tone)))).toEqual([
        [],
        ['bg-warning'],
        ['bg-destructive'],
    ])
    expect(screen.getByText('799 / 1,000')).toBeTruthy()
})

test('한도는 1 에서 100,000 사이의 정수만 보낸다', async () => {
    const calls = await openList('', {}, () => createDataResponse({ updated: true }))
    choose('한도 바꾸기')

    const input = await screen.findByRole('textbox', { name: '하루 한도' })
    for (const value of ['', '0', '1.5', '100001', '많이']) {
        fireEvent.change(input, { target: { value } })
        fireEvent.click(screen.getByRole('button', { name: '저장' }))
        await screen.findByText('1~100,000 사이의 정수를 입력하세요.')
    }
    expect(getChanges(calls)).toEqual([])

    fireEvent.change(input, { target: { value: '100,000' } })
    fireEvent.click(screen.getByRole('button', { name: '저장' }))
    await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
    expect(getChanges(calls)).toEqual([{ method: 'PATCH', path: '/api/weather/keys/3/limit', body: { dailyLimit: 100_000 } }])
})

test('한도를 바꾸지 못하면 입력이 남는다', async () => {
    await openList('', {}, () => createErrorResponse(500, 'INTERNAL_ERROR', 'failed'))
    choose('한도 바꾸기')

    fireEvent.change(await screen.findByRole('textbox', { name: '하루 한도' }), { target: { value: '50' } })
    fireEvent.click(screen.getByRole('button', { name: '저장' }))
    await waitFor(() => expect(toast.showError).toHaveBeenCalledWith('한도를 바꾸지 못했습니다.'))
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: '하루 한도' }).value).toBe('50')
})

test('폐기는 최근 호출 수를 알리고 확인한 뒤에만 보낸다', async () => {
    const calls = await openList('', {}, () => createDataResponse({ id: KEY.id }))

    choose('폐기')
    expect(screen.getByRole('alertdialog').textContent).toContain('최근 24시간에 799번 호출했습니다.')
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: '취소' }))
    expect(getChanges(calls)).toEqual([])

    choose('폐기')
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: '폐기' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
    expect(getChanges(calls)).toEqual([{ method: 'DELETE', path: '/api/weather/admin/keys/3', body: undefined }])
})

test('권한이 없으면 요청 보기만 있고 이메일은 링크가 아니다', async () => {
    await openList('', { canWrite: false, canDelete: false, canOpenUsers: false })
    openMenu()

    const items = screen.getAllByRole('menuitem')
    expect(items.map(({ textContent }) => textContent)).toEqual(['요청 보기'])
    expect(items[0].getAttribute('href')).toBe('/admin/weather/logs?keyId=3')
    expect(screen.getAllByText(KEY.userEmail).some((email) => email.closest('a') !== null)).toBe(false)
})
