import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import ko from '@shared/rbms/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { createErrorResponse, stubHub } from '@tests/support/stub-hub'

type LinkStubProps = ComponentProps<'a'> & { prefetch?: boolean }

const LinkStub: FC<LinkStubProps> = ({ prefetch, ...props }) => <a {...props} data-prefetch={String(prefetch)} />

mockNextIntl(ko)
mock.module('next/navigation', () => ({ notFound: mock(), useRouter: () => ({ push: mock() }) }))
mock.module('@shared/i18n/navigation', () => ({
    Link: LinkStub,
    getPathname: ({ href }: { href: string }) => href,
    usePathname: () => '/',
    useRouter: () => ({ push: mock() }),
}))

const { ChartDetail } = await import('@widgets/rbms/charts/chart-detail')

const TEXT = ko.browse.chart

const draw = () =>
    render(<ChartDetail hash='nothash' params={{ include_scratch_auto: true }} />, {
        wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })),
    })

afterEach(() => mock.restore())

test('브라우저가 읽어 404 를 받으면 없는 차트라고 알린다', async () => {
    stubHub(() => createErrorResponse(404, 'IR_CHART_NOT_FOUND', '없음'))
    draw()

    expect(await screen.findByText(TEXT.notFoundTitle)).toBeTruthy()
    expect(screen.queryByText(TEXT.loadError)).toBeNull()
})

test('읽지 못한 것은 없는 차트가 아니다', async () => {
    stubHub(() => createErrorResponse(503, 'SERVICE_UNAVAILABLE', '고장'))
    draw()

    expect(await screen.findByText(TEXT.loadError)).toBeTruthy()
    expect(screen.queryByText(TEXT.notFoundTitle)).toBeNull()
})
