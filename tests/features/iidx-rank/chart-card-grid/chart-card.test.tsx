import { afterEach, beforeEach, expect, jest, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import type { Chart } from '@entities/iidx-rank/catalog/catalog.dto'
import type { Record as ChartRecord } from '@entities/iidx-rank/checker/checker.dto'
import { CHART_LONG_PRESS_MS, CHART_PRESS_MOVE_TOLERANCE_PX } from '@shared/iidx-rank/constants/checker'
import { LAMP_STATIC_BACKGROUNDS } from '@shared/iidx-rank/constants/dashboard'
import messages from '@shared/iidx-rank/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(messages)

const { ChartCard } = await import('@features/iidx-rank/chart-card-grid/chart-card')

const CHART: Chart = {
    id: `chart-${'a'.repeat(32)}`,
    title: '冥',
    difficulty: 'A',
    version: '12 HAPPY SKY',
    normalRank: 'S+',
    hardRank: 'S+',
    normalPersonal: false,
    hardPersonal: false,
}
const RECORD: ChartRecord = {
    chartId: CHART.id,
    lamp: 'CLEAR',
    scoreGrade: 'AA',
    exScore: null,
    missCount: null,
    source: 'manual',
    memo: '',
    updatedAt: '2026-12-25T00:00:00Z',
}

const renderCard = (props: Partial<ComponentProps<typeof ChartCard>> = {}) => {
    const onAdvanceLamp = mock()
    const onOpenDetails = mock()
    const { container } = render(
        <ChartCard
            chart={CHART}
            record={RECORD}
            mode='normal'
            versionDisplay='title'
            isRecordsPending={false}
            pendingLamp={null}
            isSaving={false}
            isDisabled={false}
            onAdvanceLamp={onAdvanceLamp}
            onOpenDetails={onOpenDetails}
            {...props}
        />,
    )

    return {
        button: screen.getByRole('button'),
        getLamp: () => container.querySelector('[data-lamp]')?.getAttribute('data-lamp'),
        getCalls: () => ({ advance: onAdvanceLamp.mock.calls.length, open: onOpenDetails.mock.calls.length }),
        container,
    }
}

beforeEach(() => {
    jest.useFakeTimers()
})
afterEach(() => {
    jest.useRealTimers()
})

test('짧게 누르면 램프만 바뀐다', () => {
    const { button, getCalls } = renderCard()
    fireEvent.pointerDown(button, { button: 0 })
    jest.advanceTimersByTime(CHART_LONG_PRESS_MS - 1)
    fireEvent.pointerUp(button)
    fireEvent.click(button, { detail: 1 })
    jest.advanceTimersByTime(CHART_LONG_PRESS_MS)

    expect(getCalls()).toEqual({ advance: 1, open: 0 })
})

test('길게 누르면 상세만 열리고, 이어서 키보드로 누르면 램프가 바뀐다', () => {
    const { button, getCalls } = renderCard()
    fireEvent.pointerDown(button, { button: 0 })
    jest.advanceTimersByTime(CHART_LONG_PRESS_MS)
    fireEvent.pointerUp(button)
    fireEvent.click(button, { detail: 1 })

    expect(getCalls()).toEqual({ advance: 0, open: 1 })

    fireEvent.contextMenu(button)
    fireEvent.click(button, { detail: 0 })
    expect(getCalls()).toEqual({ advance: 1, open: 2 })
})

test('허용한 거리까지는 누르기로 보고, 더 움직이면 아무 일도 하지 않는다', () => {
    const { button, getCalls } = renderCard()
    const press = (clientX: number) => {
        fireEvent.pointerDown(button, { button: 0, clientX: 0, clientY: 0 })
        fireEvent.pointerMove(button, { clientX, clientY: 0 })
        fireEvent.pointerUp(button)
        fireEvent.click(button, { detail: 1 })
    }

    press(CHART_PRESS_MOVE_TOLERANCE_PX + 1)
    expect(getCalls()).toEqual({ advance: 0, open: 0 })

    press(CHART_PRESS_MOVE_TOLERANCE_PX)
    expect(getCalls()).toEqual({ advance: 1, open: 0 })
})

test('우클릭과 Shift+Enter 로 상세가 열린다', () => {
    const { button, getCalls } = renderCard()

    expect(fireEvent.contextMenu(button)).toBe(false)
    expect(fireEvent.keyDown(button, { key: 'Enter', shiftKey: true })).toBe(false)
    expect(fireEvent.keyDown(button, { key: 'Enter' })).toBe(true)
    expect(getCalls()).toEqual({ advance: 0, open: 2 })
})

test('잠긴 카드는 우클릭해도 열리지 않는다', () => {
    const { button, getCalls } = renderCard({ isDisabled: true })
    fireEvent.contextMenu(button)

    expect(getCalls()).toEqual({ advance: 0, open: 0 })
})

test('하드게이지에서는 하드 미만 램프를 표시하지 않고 이름에는 남긴다', () => {
    const { button, getLamp } = renderCard({ mode: 'hard' })

    expect(getLamp()).toBe('NO_PLAY')
    expect(button.getAttribute('aria-label')).toBe(`冥 · ${messages.difficulty.A} · ${messages.lamp.CLEAR} · AA`)
})

test('램프 색은 대시보드와 같은 값을 쓰고 미플레이는 칠하지 않는다', () => {
    const readBackground = (record: ChartRecord | undefined) => {
        const { container } = renderCard({ record })
        const background = container.querySelector<HTMLElement>('[data-lamp]')?.style.background
        cleanup()

        return background
    }

    expect([readBackground(RECORD), readBackground(undefined)]).toEqual([LAMP_STATIC_BACKGROUNDS.CLEAR, ''])
})

test('저장하는 동안 고른 램프를 먼저 보인다', () => {
    const { button, getLamp } = renderCard({ isSaving: true, pendingLamp: 'NO_PLAY' })

    expect([getLamp(), button.getAttribute('aria-busy')]).toEqual(['NO_PLAY', 'true'])
})

test('로고는 실제 파일 경로로 불러온다', () => {
    const { container } = renderCard({ chart: { ...CHART, version: 'HAPPY SKY' }, versionDisplay: 'logo' })
    const source = decodeURIComponent(container.querySelector('img')?.getAttribute('src') ?? '')

    expect(source).toContain('/sites/iidx-rank/iidx-logo/12-happy-sky.png')
})
