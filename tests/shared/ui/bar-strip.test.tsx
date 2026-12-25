import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { act, render, screen, waitFor } from '@testing-library/react'
import type { FC } from 'react'
import { BarStrip } from '@shared/ui/bar-strip'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const STRIP_WIDTH = 100
const WIDE_STRIP_WIDTH = 200
const CELL_WIDTH = 60
const CELLS = ['첫 칸', '가운데 칸', '끝 칸']

const readMedia = window.matchMedia.bind(window)
const matchMedia = spyOn(window, 'matchMedia')
const scrollTo = spyOn(HTMLElement.prototype, 'scrollTo')
const NativeResizeObserver = globalThis.ResizeObserver

let sizeObservers: { notify: () => void; disconnect: ReturnType<typeof mock> }[] = []

class FakeResizeObserver {
    observe = mock()
    disconnect = mock()

    constructor(notify: () => void) {
        sizeObservers.push({ notify, disconnect: this.disconnect })
    }
}

const setReducedMotion = (isReduced: boolean) =>
    matchMedia.mockImplementation((query) => {
        const list = readMedia(query)
        if (query === REDUCED_MOTION_QUERY) Object.defineProperty(list, 'matches', { value: isReduced })
        return list
    })

const setRect = (left: number, width: number) => (node: HTMLElement | null) => {
    if (node) node.getBoundingClientRect = () => new DOMRect(left, 0, width, 0)
}

const resizeStrip = (width: number) => {
    setRect(0, width)(screen.getByTestId('strip'))
    sizeObservers.forEach(({ notify }) => notify())
}

const Strip: FC<{ current?: string; note?: string; width?: number; onFocus?: () => void }> = ({ current, note, width = STRIP_WIDTH, onFocus }) => (
    <BarStrip ref={setRect(0, width)} data-testid='strip' onFocus={onFocus}>
        {CELLS.map((cell, index) => (
            <a
                key={cell}
                ref={setRect(index * CELL_WIDTH, CELL_WIDTH)}
                href={`/${cell}`}
                aria-current={cell === current ? 'page' : undefined}
                data-state={note}>
                {cell}
            </a>
        ))}
    </BarStrip>
)

beforeEach(() => {
    sizeObservers = []
    Object.assign(globalThis, { ResizeObserver: FakeResizeObserver })
    setReducedMotion(false)
    scrollTo.mockImplementation(() => undefined)
})

afterEach(() => {
    Object.assign(globalThis, { ResizeObserver: NativeResizeObserver })
    scrollTo.mockReset()
    matchMedia.mockReset()
})

describe('BarStrip', () => {
    test('처음 그릴 때 가려진 켜진 칸을 가운데로 바로 옮긴다', () => {
        render(<Strip current='끝 칸' />)

        expect<unknown>(scrollTo.mock.calls).toEqual([[{ left: 100, behavior: 'instant' }]])
    })

    test('켜진 칸이 다 보이면 옮기지 않는다', () => {
        render(<Strip current='첫 칸' />)

        expect(scrollTo).not.toHaveBeenCalled()
    })

    test.each([
        { isReduced: false, behavior: 'smooth' },
        { isReduced: true, behavior: 'instant' },
    ])('켜진 칸이 바뀌면 그 칸으로 옮긴다: %p', async ({ isReduced, behavior }) => {
        setReducedMotion(isReduced)
        const { rerender } = render(<Strip current='첫 칸' />)
        rerender(<Strip current='끝 칸' />)

        await waitFor(() => expect<unknown>(scrollTo.mock.calls).toEqual([[{ left: 100, behavior }]]))
    })

    test('켜진 칸이 그대로면 다른 상태가 바뀌어도 옮기지 않는다', async () => {
        const { rerender } = render(<Strip current='끝 칸' />)
        rerender(<Strip current='끝 칸' note='open' />)
        await waitFor(() => expect(screen.getByText('끝 칸').getAttribute('data-state')).toBe('open'))
        await Bun.sleep(0)

        expect(scrollTo).toHaveBeenCalledTimes(1)
    })

    test('폭이 줄어 켜진 칸이 가려지면 바로 다시 옮기고, 보이면 그대로 둔다', () => {
        const { unmount } = render(<Strip current='끝 칸' width={WIDE_STRIP_WIDTH} />)
        resizeStrip(WIDE_STRIP_WIDTH)
        expect(scrollTo).not.toHaveBeenCalled()

        resizeStrip(STRIP_WIDTH)
        expect<unknown>(scrollTo.mock.calls).toEqual([[{ left: 100, behavior: 'instant' }]])

        unmount()
        expect(sizeObservers.map(({ disconnect }) => disconnect.mock.calls.length)).toEqual([1])
    })

    test.each([
        { position: '앞이 가려진 칸', left: -20, scrollLeft: 10 },
        { position: '다 보이는 칸', left: 40, scrollLeft: 30 },
        { position: '뒤가 가려진 칸', left: 60.4, scrollLeft: 51 },
    ])('키보드로 간 칸은 가려진 만큼만 옮긴다: $position', async ({ left, scrollLeft }) => {
        const handleFocus = mock()
        render(<Strip onFocus={handleFocus} />)
        const strip = screen.getByTestId('strip')
        const cell = screen.getByText('가운데 칸')
        strip.scrollLeft = 30
        setRect(left, CELL_WIDTH)(cell)
        await act(async () => cell.focus())

        expect(strip.scrollLeft).toBe(scrollLeft)
        expect(handleFocus).toHaveBeenCalledTimes(1)
    })

    test('포인터로 누른 칸은 그 자리에 둔다', async () => {
        render(<Strip />)
        const cell = screen.getByText('끝 칸')
        cell.matches = (selector: string) => !selector.startsWith(':focus-visible')
        await act(async () => cell.focus())

        expect(screen.getByTestId('strip').scrollLeft).toBe(0)
    })
})
