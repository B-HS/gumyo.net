import { afterEach, expect, jest, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { FC } from 'react'
import { ScreenshotCarousel } from '@features/portfolio/screenshot-carousel/screenshot-carousel'
import messages from '@shared/portfolio/messages/ko.json'

const AUTO_ADVANCE_MS = 5000
const DRAG_START_X = 500

const createScreenshots = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
        src: `/sites/portfolio/01-a/${index}.png`,
        publicPath: `/01-a/${index}.png`,
        width: 1600,
        height: 900,
    }))

const Carousel: FC<{ count: number }> = ({ count }) => (
    <NextIntlClientProvider locale='ko' messages={messages}>
        <ScreenshotCarousel screenshots={createScreenshots(count)} alt='A' />
    </NextIntlClientProvider>
)

const readCurrent = () => screen.getAllByRole('button').findIndex((dot) => dot.getAttribute('aria-current') === 'true') + 1

const dragSlides = (container: HTMLElement, distance: number, endEvent: 'pointerUp' | 'pointerCancel' = 'pointerUp') => {
    const track = container.querySelector('section > div')
    if (!track) throw new Error('그림 줄이 없다')
    track.setPointerCapture = () => {}
    fireEvent.pointerDown(track, { clientX: DRAG_START_X, isPrimary: true, button: 0 })
    fireEvent.pointerMove(track, { clientX: DRAG_START_X + distance })
    fireEvent[endEvent](track, { clientX: DRAG_START_X + distance })
}

afterEach(() => {
    jest.useRealTimers()
})

test('점을 누르면 그 그림으로 간다', () => {
    render(<Carousel count={3} />)

    fireEvent.click(screen.getByRole('button', { name: 'Slide 3' }))

    expect(readCurrent()).toBe(3)
    expect(screen.getByText('03 / 03')).toBeDefined()
})

test('50px 이상 끌면 넘기고 양 끝은 이어진다. 취소된 끌기는 넘기지 않는다', () => {
    const { container } = render(<Carousel count={3} />)

    dragSlides(container, -49)
    expect(readCurrent()).toBe(1)
    dragSlides(container, -200, 'pointerCancel')
    expect(readCurrent()).toBe(1)
    dragSlides(container, 50)
    expect(readCurrent()).toBe(3)
    dragSlides(container, -50)
    expect(readCurrent()).toBe(1)
})

test('5초마다 넘어가고 마우스를 올린 동안 멈춘다', () => {
    jest.useFakeTimers()
    const { container } = render(<Carousel count={3} />)
    const carousel = container.querySelector('section')
    if (!carousel) throw new Error('그림 칸이 없다')

    act(() => jest.advanceTimersByTime(AUTO_ADVANCE_MS))
    expect(readCurrent()).toBe(2)

    fireEvent.pointerEnter(carousel, { pointerType: 'mouse' })
    act(() => jest.advanceTimersByTime(AUTO_ADVANCE_MS * 2))
    expect(readCurrent()).toBe(2)

    fireEvent.pointerLeave(carousel)
    act(() => jest.advanceTimersByTime(AUTO_ADVANCE_MS))
    expect(readCurrent()).toBe(3)
})

test('그림이 하나면 번호와 점을 그리지 않는다', () => {
    render(<Carousel count={1} />)

    expect(screen.queryAllByRole('button')).toEqual([])
    expect(screen.queryByText('01 / 01')).toBeNull()
})
