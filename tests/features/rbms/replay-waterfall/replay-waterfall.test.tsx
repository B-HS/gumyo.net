import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import type { ReplayWaterfallProps } from '@features/rbms/replay-waterfall/replay-waterfall'
import ko from '@shared/rbms/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { MAX_RENDERED_REPLAY_EVENTS, ReplayWaterfall } = await import('@features/rbms/replay-waterfall/replay-waterfall')

const draw = (props: ReplayWaterfallProps) => renderToStaticMarkup(<ReplayWaterfall {...props} />)

describe('입력 워터폴', () => {
    test('1초를 96px 로, 레인을 28px 간격으로 놓는다', () => {
        const html = draw({
            events: [
                { t_us: 0, lane: 3, press: true },
                { t_us: 2_500_000, lane: 1, press: false },
            ],
            durationUs: 10_000_000,
        })

        expect(html).toContain('<rect x="64" y="28" width="3" height="26" class="fill-chart-2">')
        expect(html).toContain('<rect x="304" y="0" width="3" height="26" class="fill-chart-4">')
        expect(html).toContain('width="1024" height="56"')
        expect(html.match(/<line/g)).toHaveLength(10)
    })

    test('짧은 리플레이도 폭이 720px 보다 좁지 않다', () => {
        expect(draw({ events: [{ t_us: 0, lane: 0, press: true }], durationUs: 0 })).toContain('width="784" height="28"')
    })

    test('레인 0 은 스크래치이고 이름에 레인과 이벤트의 수를 적는다', () => {
        const html = draw({
            events: [
                { t_us: 0, lane: 0, press: true },
                { t_us: 500_000, lane: 3, press: false },
            ],
            durationUs: 500_000,
        })

        expect(html).toContain('>SC</text>')
        expect(html).toContain('>3</text>')
        expect(html).toContain('aria-label="레인 2개에 걸친 입력 이벤트 2건, 총 길이 1.0초"')
    })

    test('아주 긴 리플레이는 앞쪽만 그린다', () => {
        const events = Array.from({ length: MAX_RENDERED_REPLAY_EVENTS + 5 }, (_, index) => ({ t_us: index * 1000, lane: 1, press: true }))

        expect(draw({ events, durationUs: 5_000_000 }).match(/fill-chart-2/g)).toHaveLength(MAX_RENDERED_REPLAY_EVENTS)
    })
})
