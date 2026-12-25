import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { DEFAULT_CURVE_ADJUSTMENTS, DEFAULT_PARAMETRIC_ADJUSTMENTS } from '@shared/scan-cropper/lib/color-adjustments'
import messages from '@shared/scan-cropper/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(messages)

const { CurvePanel } = await import('@features/scan-cropper/save-panel/curve-panel')

const renderPanel = (props: Partial<ComponentProps<typeof CurvePanel>> = {}) => {
    const handlers = { onChannelChange: mock(), onModeChange: mock(), onChange: mock(), onParametricChange: mock() }
    render(
        <CurvePanel
            curves={DEFAULT_CURVE_ADJUSTMENTS}
            channel='rgb'
            mode='points'
            parametric={DEFAULT_PARAMETRIC_ADJUSTMENTS}
            {...handlers}
            {...props}
        />,
    )
    return handlers
}

test('곡선 모드와 채널을 이름으로 고른다', () => {
    const { onChannelChange, onModeChange } = renderPanel()

    expect(screen.getByRole('radiogroup', { name: '곡선 모드' })).toBeDefined()
    expect(screen.getByRole('radiogroup', { name: '곡선 채널' })).toBeDefined()

    fireEvent.click(screen.getByRole('radio', { name: '파랑' }))
    fireEvent.click(screen.getByRole('radio', { name: '파라메트릭' }))
    expect(onChannelChange.mock.calls).toEqual([['blue']])
    expect(onModeChange.mock.calls).toEqual([['parametric']])
})

test('고른 채널의 점을 바꾸면 그 채널로 알린다', () => {
    const { onChange } = renderPanel({ channel: 'red' })

    fireEvent.keyDown(screen.getByRole('slider', { name: '빨강 포인트 1' }), { key: 'ArrowUp' })
    expect(onChange.mock.calls).toEqual([['red', [{ x: 0, y: 0.01 }, ...DEFAULT_CURVE_ADJUSTMENTS.red.slice(1)]]])
})

test('파라메트릭은 곡선을 보기만 하고 네 영역의 값을 바꾼다', () => {
    const { onParametricChange } = renderPanel({ mode: 'parametric', parametric: { ...DEFAULT_PARAMETRIC_ADJUSTMENTS, lights: 12 } })

    expect(screen.getByRole('group', { name: '파라메트릭 곡선' })).toBeDefined()
    expect(screen.getAllByRole('slider')).toHaveLength(4)
    expect(screen.getByText('+12')).toBeDefined()

    fireEvent.keyDown(screen.getByRole('slider', { name: '그림자' }), { key: 'ArrowRight' })
    expect(onParametricChange.mock.calls).toEqual([['shadows', 1]])
})
