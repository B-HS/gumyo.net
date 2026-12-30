import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { fireEvent, render } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { Scrollbar } from '@shared/ui/scrollbar.client'

const FINGER = { pointerId: 1, pointerType: 'touch', button: 0 }
const TRACK_HEIGHT = 508
const THUMB_HEIGHT = 100

let pageHeight = 0
let scrolls: ScrollToOptions[] = []

const setSize = (element: Element, name: 'clientHeight' | 'scrollHeight', read: () => number) =>
    Object.defineProperty(element, name, { configurable: true, get: read })

const renderScrollbar = (targetRef?: ComponentProps<typeof Scrollbar>['targetRef']) => {
    const { container } = render(<Scrollbar targetRef={targetRef} />)
    const track = container.querySelector('[data-slot=virtual-scroll-track-y]')
    const thumb = container.querySelector('[data-slot=virtual-scroll-thumb-y]')
    if (!track || !thumb) throw new Error('막대가 없다')

    setSize(track, 'clientHeight', () => TRACK_HEIGHT)
    setSize(thumb, 'clientHeight', () => THUMB_HEIGHT)
    return { root: container.firstElementChild, thumb }
}

beforeEach(() => {
    pageHeight = window.innerHeight + 2000
    document.documentElement.scrollTop = 0
    scrolls = []
    setSize(document.documentElement, 'scrollHeight', () => pageHeight)
    spyOn(window, 'scrollTo').mockImplementation((options) => {
        if (typeof options !== 'object') return
        scrolls.push(options)
        document.documentElement.scrollTop = options.top ?? 0
    })
})

afterEach(() => {
    mock.restore()
    Reflect.deleteProperty(document.documentElement, 'scrollHeight')
})

test('막대를 끈 거리만큼 부드러운 스크롤 없이 바로 옮긴다', () => {
    const { root, thumb } = renderScrollbar()

    fireEvent.pointerDown(thumb, { ...FINGER, clientY: 50 })
    expect(root?.getAttribute('data-dragging')).toBe('true')
    fireEvent.pointerMove(thumb, { ...FINGER, clientY: 90 })
    fireEvent.pointerMove(thumb, { ...FINGER, clientY: 900 })
    fireEvent.pointerUp(thumb, FINGER)
    fireEvent.pointerMove(thumb, { ...FINGER, clientY: 60 })

    expect(scrolls).toEqual([
        { top: 200, behavior: 'instant' },
        { top: 2000, behavior: 'instant' },
    ])
    expect(root?.getAttribute('data-dragging')).toBe('false')
})

test('끄는 동안 목록이 길어져도 보던 자리에서 이어서 옮긴다', () => {
    const { thumb } = renderScrollbar()

    fireEvent.pointerDown(thumb, { ...FINGER, clientY: 0 })
    fireEvent.pointerMove(thumb, { ...FINGER, clientY: 200 })
    pageHeight += 2000
    fireEvent.pointerMove(thumb, { ...FINGER, clientY: 201 })
    fireEvent.pointerMove(thumb, { ...FINGER, clientY: 211 })

    expect(scrolls.map(({ top }) => top)).toEqual([1000, 1010, 1110])
})

test('다른 손가락과 막대 밖을 누른 것은 무시한다', () => {
    const { root, thumb } = renderScrollbar()

    fireEvent.pointerDown(root ?? thumb, { ...FINGER, clientY: 0 })
    fireEvent.pointerMove(thumb, { ...FINGER, clientY: 100 })
    fireEvent.pointerDown(thumb, { ...FINGER, clientY: 0 })
    fireEvent.pointerMove(thumb, { ...FINGER, pointerId: 2, clientY: 100 })

    expect(scrolls).toEqual([])
})

test('칸의 막대는 창이 아니라 그 칸을 옮긴다', () => {
    const list = document.createElement('div')
    setSize(list, 'clientHeight', () => 500)
    setSize(list, 'scrollHeight', () => 4500)
    spyOn(list, 'scrollTo').mockImplementation((options) => {
        list.scrollTop = typeof options === 'object' ? (options.top ?? 0) : 0
    })
    const { root, thumb } = renderScrollbar({ current: list })

    fireEvent.pointerDown(thumb, { ...FINGER, clientY: 0 })
    fireEvent.pointerMove(thumb, { ...FINGER, clientY: 40 })

    expect(root?.querySelector('[data-mode=container]')).not.toBeNull()
    expect(list.scrollTop).toBe(400)
    expect(scrolls).toEqual([])
})
