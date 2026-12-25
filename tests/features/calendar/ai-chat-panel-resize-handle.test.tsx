import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { AiChatPanelResizeHandle } from '@features/calendar/ai-chat-panel/ai-chat-panel-resize-handle'

const PANEL_RIGHT_PX = 1000

const renderHandle = (width = 400) => {
    const onWidthChange = mock<(width: number) => void>()
    render(<AiChatPanelResizeHandle label='패널 크기 조절' width={width} onWidthChange={onWidthChange} />)
    const handle = screen.getByRole('separator', { name: '패널 크기 조절' })
    handle.setPointerCapture = mock()
    if (handle.parentElement) handle.parentElement.getBoundingClientRect = () => new DOMRect(0, 0, PANEL_RIGHT_PX, 100)
    return { handle, readWidths: () => onWidthChange.mock.calls.map(([next]) => next) }
}

test('지금 너비와 범위를 알리고 방향키, Home, End 로 바꾼다', () => {
    const { handle, readWidths } = renderHandle()
    expect(['aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'tabindex'].map((name) => handle.getAttribute(name))).toEqual([
        '400',
        '320',
        '640',
        '0',
    ])

    for (const key of ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'a']) fireEvent.keyDown(handle, { key })
    expect(readWidths()).toEqual([416, 384, 320, 640])
})

test('너비를 화면 칸의 오른쪽 끝에서 재고 320 에서 640 사이로 막는다', () => {
    const { handle, readWidths } = renderHandle()
    fireEvent.pointerMove(handle, { clientX: 500 })
    fireEvent.pointerDown(handle, { button: 0, pointerId: 1 })
    for (const clientX of [500, 100, 900]) fireEvent.pointerMove(handle, { clientX })
    fireEvent.pointerUp(handle)
    fireEvent.pointerMove(handle, { clientX: 550 })

    expect(readWidths()).toEqual([500, 640, 320])
})

test('끌기가 취소되면 더 따라가지 않는다', () => {
    const { handle, readWidths } = renderHandle()
    fireEvent.pointerDown(handle, { button: 0, pointerId: 1 })
    fireEvent.pointerCancel(handle)
    fireEvent.pointerMove(handle, { clientX: 500 })

    expect(readWidths()).toEqual([])
})
