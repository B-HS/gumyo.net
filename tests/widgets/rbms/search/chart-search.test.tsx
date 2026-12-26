import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import type { ChartMeta } from '@entities/rbms/chart/chart.schema'
import ko from '@shared/rbms/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { focusByKeyboard } from '@tests/support/focus-by-keyboard'
import { mockNextIntl } from '@tests/support/next-intl'
import { createErrorResponse, stubHub } from '@tests/support/stub-hub'

type LinkStubProps = ComponentProps<'a'> & { prefetch?: boolean }

const LinkStub: FC<LinkStubProps> = ({ prefetch, ...props }) => <a {...props} data-prefetch={String(prefetch)} />

mockNextIntl(ko)
mock.module('next/navigation', () => ({ useRouter: () => ({ push: mock() }), useSearchParams: () => new URLSearchParams() }))
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub, getPathname: ({ href }: { href: string }) => href }))

const { ChartSearch } = await import('@widgets/rbms/search/chart-search')

const PARAMS = { sort: 'title', page: 1, limit: 20 } as const
const CHART: ChartMeta = {
    md5: 'a'.repeat(32),
    sha256: 'b'.repeat(64),
    title: '곡',
    subtitle: '',
    genre: '',
    artist: '',
    subartist: '',
    level: 12,
    total: null,
    mode: 'BEAT_7K',
    lntype: 0,
    judge: 75,
    minbpm: 150,
    maxbpm: 150,
    notes: 1234,
    has_ln: false,
    has_cn: false,
    has_hcn: false,
    has_mine: false,
    has_random: false,
    has_stop: false,
    url: null,
    appendurl: null,
    extra: {},
}

const createPage = () => Response.json({ success: true, data: [CHART], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } })
const draw = () =>
    render(<ChartSearch params={PARAMS} />, { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) })

afterEach(() => mock.restore())

test('결과의 제목은 차트를 미리 요청하지 않는다', async () => {
    stubHub(createPage)
    draw()
    const link = await screen.findByRole('link', { name: '곡' })

    expect(link.getAttribute('href')).toBe(`/charts/${CHART.sha256}`)
    expect(link.dataset.prefetch).toBe('false')
})

test('키보드로 다시 시도하면 초점이 불러온 내용으로 간다', async () => {
    let isBroken = true
    stubHub(() => (isBroken ? createErrorResponse(503, 'SERVICE_UNAVAILABLE', '고장') : createPage()))
    draw()
    const retry = await screen.findByRole('button', { name: ko.pages.shared.retry })
    isBroken = false
    focusByKeyboard(retry)
    fireEvent.click(retry)

    const link = await screen.findByRole('link', { name: '곡' })
    await waitFor(() => expect(document.activeElement).toBe(link.closest('[data-slot=page-content]')))
})
