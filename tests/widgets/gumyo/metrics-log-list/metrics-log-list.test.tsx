import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/metrics/logs',
    useSearchParams: () => new URLSearchParams(),
    useRouter: () => ({ push: mock(), replace: mock() }),
}))

const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { metricsLogListSchema } = await import('@widgets/gumyo/metrics-log-list/metrics-log-list-query')
const { MetricsLogList } = await import('@widgets/gumyo/metrics-log-list/metrics-log-list.client')
const { MetricsDeviceList } = await import('@widgets/gumyo/metrics-device-list/metrics-device-list.client')

const RECEIVED_AT = '2026-12-25T01:00:00.000Z'
const DEVICE = {
    deviceId: 'mac-1',
    tokenId: 3,
    tokenAlias: 'demo',
    hostname: 'studio',
    os: 'macOS',
    arch: 'arm64',
    agentVersion: '1.2.0',
    firstSeenAt: RECEIVED_AT,
    lastSeenAt: RECEIVED_AT,
    online: true,
}
const LOG = {
    deviceId: 'mac-1',
    tokenAlias: 'demo',
    hostname: 'studio',
    agentVersion: '1.2.0',
    payload: { cpu: { usage: 12 }, memory: 40 },
    receivedAt: RECEIVED_AT,
}

const answer = ({ path }: HubCall) => {
    if (path.includes('/devices')) return createDataResponse([DEVICE])
    if (path.includes('/series')) return createDataResponse({ points: [10, 30, 20].map((v) => ({ t: RECEIVED_AT, v })) })
    return Response.json({ success: true, data: [LOG, LOG], pagination: { page: 1, limit: 30, total: 2, totalPages: 1 } })
}

const renderList = (search = '') => {
    const calls = stubHub(answer)
    render(
        <TooltipProvider>
            <MetricsLogList query={parseListQuery(metricsLogListSchema, search)} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    return calls
}

afterEach(() => mock.restore())

test('기기를 고르면 그 기기가 보낸 첫 수의 추이를 보이고, 다른 수를 고를 수 있다', async () => {
    const calls = renderList('deviceId=mac-1')
    const chart = await screen.findByRole('img')

    expect(chart.getAttribute('aria-label')).toBe('cpu.usage 추이. 값 3개, 최저 10, 최고 30, 마지막 20')
    const field = screen.getByRole<HTMLSelectElement>('combobox', { name: '추이로 볼 값' })
    expect([...field.options].map(({ value }) => value).filter(Boolean)).toEqual(['cpu.usage', 'memory'])
    expect(calls.map(({ path }) => path)).toContain('/api/metrics/series?deviceId=mac-1&field=cpu.usage')
    expect(await screen.findByRole('link', { name: '기기 조건 빼기' })).toBeDefined()
})

test('기기를 고르지 않으면 추이를 묻지 않는다', async () => {
    const calls = renderList()
    expect(await screen.findAllByText('studio')).not.toHaveLength(0)

    expect(screen.queryByRole('img')).toBeNull()
    expect(calls.some(({ path }) => path.includes('/series'))).toBe(false)
})

test('기기 목록의 이름은 그 기기의 기록으로 간다', async () => {
    stubHub(answer)
    render(
        <TooltipProvider>
            <MetricsDeviceList />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )

    expect((await screen.findByRole('link', { name: 'studio' })).getAttribute('href')).toBe('/admin/metrics/logs?deviceId=mac-1')
    expect(screen.getByText('켜짐')).toBeDefined()
    expect(screen.getByText('macOS · arm64')).toBeDefined()
})
