import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/weather/cache',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))
const toast = setUpFakeToast()

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { WeatherCacheList } = await import('@widgets/gumyo/weather-admin/weather-cache-list.client')
const { weatherCacheListSchema } = await import('@widgets/gumyo/weather-admin/weather-cache-query')

const CURRENT = {
    kind: 'current',
    nx: 60,
    ny: 127,
    baseDate: '20261225',
    baseTime: '1400',
    expiresAt: '2999-01-01T00:00:00.000Z',
    isNoData: false,
}
const EXPIRED = { ...CURRENT, kind: 'short-term', nx: 98, ny: 76, expiresAt: '2020-01-01T00:00:00.000Z', isNoData: true }

const openList = (search = '', { entries = [CURRENT, EXPIRED], canClear = true } = {}) => {
    const calls = stubHub(({ method }) =>
        method === 'DELETE' ? createDataResponse({ removed: 2 }) : createDataResponse({ capacity: 1000, entries }),
    )
    render(
        <TooltipProvider>
            <WeatherCacheList query={parseListQuery(weatherCacheListSchema, search)} canClear={canClear} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    return calls
}

const getRemovals = (calls: readonly HubCall[]) => calls.filter(({ method }) => method === 'DELETE').map(({ path }) => path)

beforeEach(() => void mock.restore())
afterEach(cleanup)

test('발표 시각을 한국 시각으로 보이고, 지난 것과 자료가 없는 것을 표시한다', async () => {
    openList()

    const current = (await screen.findByText('60, 127')).closest('tr')?.textContent
    const expired = screen.getByText('98, 76').closest('tr')?.textContent
    expect(current).toContain('2026.12.25 14:00')
    expect(current).not.toContain('지남')
    expect(expired).toContain('지남')
    expect(expired).toContain('자료 없음')
    expect(screen.getByText('/ 1,000', { exact: false }).textContent).toBe('2 / 1,000')
})

test('종류로 거른다', async () => {
    openList('kind=short-term')

    await screen.findByText('98, 76')
    expect(screen.queryAllByText('60, 127')).toHaveLength(0)
})

test('격자 하나를 비우고 지운 수를 알린다', async () => {
    const calls = openList()

    fireEvent.click(await screen.findByRole('button', { name: '격자 60, 127 비우기' }))
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('예보 2개를 비웠습니다.'))
    expect(getRemovals(calls)).toEqual(['/api/weather/admin/cache?nx=60&ny=127'])
})

test('모두 비우기는 확인한 뒤에만 보낸다', async () => {
    const calls = openList('kind=current')
    await screen.findByText('60, 127')

    fireEvent.click(screen.getByRole('button', { name: '모두 비우기' }))
    const dialog = screen.getByRole('alertdialog')
    expect(dialog.textContent).toContain('저장된 예보 2개를 지웁니다.')
    expect(getRemovals(calls)).toEqual([])

    fireEvent.click(within(dialog).getByRole('button', { name: '모두 비우기' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
    expect(getRemovals(calls)).toEqual(['/api/weather/admin/cache'])
})

test('비어 있으면 안내가 나오고, 권한이 없으면 비우기가 없다', async () => {
    openList('', { entries: [], canClear: false })

    await screen.findByText('저장된 예보가 없습니다')
    expect(screen.getByText('서버를 다시 켜면 비워집니다.')).toBeTruthy()
    expect(screen.queryAllByRole('button', { name: /비우기/ })).toHaveLength(0)
})
