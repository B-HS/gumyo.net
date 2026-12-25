import { describe, expect, test } from 'bun:test'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { type FC, useRef } from 'react'
import { ScrollThumb } from '@shared/mail/ui/scroll-thumb'

const CLIENT_HEIGHT_PX = 100
const ANIMATION_FRAME_WAIT_MS = 50

const Sample: FC = () => {
    const containerRef = useRef<HTMLDivElement>(null)

    return (
        <div className='relative'>
            <div ref={containerRef} data-testid='scroller' />
            <ScrollThumb containerRef={containerRef} />
        </div>
    )
}

const waitForFrame = () => act(async () => new Promise((resolve) => setTimeout(resolve, ANIMATION_FRAME_WAIT_MS)))

const setScroll = (scrollHeight: number, scrollTop: number) => {
    const scroller = screen.getByTestId('scroller')
    Object.entries({ clientHeight: CLIENT_HEIGHT_PX, scrollHeight, scrollTop }).forEach(([name, value]) =>
        Object.defineProperty(scroller, name, { configurable: true, value }),
    )
    return scroller
}

const readThumb = (container: HTMLElement) => {
    const thumb = container.querySelector('[data-slot="scroll-thumb"] > div')
    if (!(thumb instanceof HTMLElement)) return null
    const { height, top, opacity } = thumb.style
    return { height, top, opacity }
}

describe('ScrollThumb', () => {
    test('스크롤할 수 있으면 숨은 막대를 두고 스크롤하면 보인다', async () => {
        const { container } = render(<Sample />)
        const scroller = setScroll(CLIENT_HEIGHT_PX * 4, 0)
        await waitForFrame()
        expect(readThumb(container)).toEqual({ height: '25%', top: '0%', opacity: '0' })

        setScroll(CLIENT_HEIGHT_PX * 4, CLIENT_HEIGHT_PX * 3)
        fireEvent.scroll(scroller)
        await waitForFrame()
        expect(readThumb(container)).toEqual({ height: '25%', top: '75%', opacity: '1' })
    })

    test('아주 긴 목록의 끝에서도 막대가 칸 안에 남는다', async () => {
        const { container } = render(<Sample />)
        setScroll(CLIENT_HEIGHT_PX * 100, CLIENT_HEIGHT_PX * 99)
        await waitForFrame()
        expect(readThumb(container)).toMatchObject({ height: '10%', top: '90%' })
    })

    test('스크롤할 내용이 없으면 막대를 그리지 않는다', async () => {
        const { container } = render(<Sample />)
        setScroll(CLIENT_HEIGHT_PX, 0)
        await waitForFrame()
        expect(readThumb(container)).toBeNull()
    })
})
