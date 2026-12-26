import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { Replay } from '@entities/rbms/replay/replay.schema'
import ko from '@shared/rbms/messages/ko.json'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { focusByKeyboard } from '@tests/support/focus-by-keyboard'
import { mockNextIntl } from '@tests/support/next-intl'
import { createErrorResponse, stubHub } from '@tests/support/stub-hub'

type LinkStubProps = ComponentProps<'a'> & { prefetch?: boolean }

const LinkStub: FC<LinkStubProps> = ({ prefetch, ...props }) => <a {...props} data-prefetch={String(prefetch)} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))

const { ReplayDetail } = await import('@widgets/rbms/replays/replay-detail')

const REPLAY: Replay = {
    api_version: 1,
    id: 'rp_1',
    format: 'rbms-replay',
    chart: { md5: 'a'.repeat(32), sha256: 'b'.repeat(64) },
    score_id: null,
    mode: 'BEAT_7K',
    random: 'Off',
    random_p2: null,
    seed: 7,
    lntype: 0,
    offset_ms: 0,
    judge_rate: 100,
    scratch_auto: false,
    constant: false,
    gauge: 'Normal',
    client_build_sha256: null,
    events: [],
    event_count: 0,
    duration_us: 1_234_567,
    size: 2048,
    extra: {},
}

const draw = (changes: Partial<Replay>) => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(RBMS_QUERY_KEY.REPLAY.DETAIL(REPLAY.id), { ...REPLAY, ...changes })
    return renderToStaticMarkup(
        <QueryClientProvider client={queryClient}>
            <ReplayDetail replayId={REPLAY.id} />
        </QueryClientProvider>,
    )
}

const openInBrowser = () =>
    render(<ReplayDetail replayId={REPLAY.id} />, {
        wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })),
    })

afterEach(() => mock.restore())

test('브라우저가 읽어 404 를 받으면 없는 리플레이라고 알리고 홈으로 잇는다', async () => {
    stubHub(() => createErrorResponse(404, 'IR_REPLAY_NOT_FOUND', '없음'))
    openInBrowser()

    expect(await screen.findByText(ko.browse.replay.notFoundTitle)).toBeTruthy()
    expect(screen.getByRole('link', { name: ko.pages.state.notFound.home }).getAttribute('href')).toBe('/')
    expect(screen.queryByText(ko.browse.replay.loadError)).toBeNull()
})

test('키보드로 다시 시도하면 초점이 불러온 내용으로 간다', async () => {
    let isBroken = true
    stubHub(() => (isBroken ? createErrorResponse(503, 'SERVICE_UNAVAILABLE', '고장') : Response.json(REPLAY)))
    openInBrowser()
    const retry = await screen.findByRole('button', { name: ko.pages.shared.retry })
    isBroken = false
    focusByKeyboard(retry)
    fireEvent.click(retry)

    const size = await screen.findByText('2,048 bytes')
    await waitFor(() => expect(document.activeElement).toBe(size.closest('[data-slot=page-content]')))
})

test('SCRATCH AUTO 로 친 리플레이에만 표지를 붙인다', () => {
    expect(draw({ scratch_auto: true })).toContain('A-SCR')
    expect(draw({ scratch_auto: false })).not.toContain('A-SCR')
})

test('길이, 크기, 차트의 링크를 적는다', () => {
    const html = draw({})

    expect(html).toContain('1.235초')
    expect(html).toContain('2,048 bytes')
    expect(html).toContain(`href="/charts/${'b'.repeat(64)}"`)
})

test('다 그리지 못한 리플레이는 몇 건만 그렸는지 적는다', () => {
    const events = Array.from({ length: 4001 }, (_, index) => ({ t_us: index, lane: 1, press: true }))

    expect(draw({ events })).toContain('전체 4,001건 중 앞 4,000건만 그립니다.')
    expect(draw({})).not.toContain('건만 그립니다.')
})
