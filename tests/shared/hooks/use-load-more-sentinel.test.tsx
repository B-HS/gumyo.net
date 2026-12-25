import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { render } from '@testing-library/react'
import type { FC } from 'react'
import { useLoadMoreSentinel } from '@shared/hooks/use-load-more-sentinel'

type FeedProps = { isEnabled: boolean; onLoadMore: () => void }

const NativeIntersectionObserver = globalThis.IntersectionObserver

let observers: { notify: (...states: boolean[]) => void; observe: ReturnType<typeof mock>; disconnect: ReturnType<typeof mock> }[] = []

class FakeIntersectionObserver {
    observe = mock()
    disconnect = mock()

    constructor(onIntersect: (entries: { isIntersecting: boolean }[]) => void) {
        const { observe, disconnect } = this
        observers.push({ notify: (...states) => onIntersect(states.map((isIntersecting) => ({ isIntersecting }))), observe, disconnect })
    }
}

const Feed: FC<FeedProps> = (props) => <div ref={useLoadMoreSentinel(props)} data-testid='sentinel' />

beforeEach(() => {
    observers = []
    Object.assign(globalThis, { IntersectionObserver: FakeIntersectionObserver })
})

afterEach(() => {
    Object.assign(globalThis, { IntersectionObserver: NativeIntersectionObserver })
})

describe('useLoadMoreSentinel', () => {
    test('끝이 화면에 들어왔을 때만 다음 목록을 부른다', () => {
        const onLoadMore = mock()
        const { getByTestId } = render(<Feed isEnabled onLoadMore={onLoadMore} />)

        expect(observers[0]?.observe).toHaveBeenCalledWith(getByTestId('sentinel'))
        observers[0]?.notify(false)
        expect(onLoadMore).not.toHaveBeenCalled()
        observers[0]?.notify(true)
        expect(onLoadMore).toHaveBeenCalledTimes(1)
    })

    test('여러 변화가 한 번에 오면 마지막 상태를 따른다', () => {
        const onLoadMore = mock()
        render(<Feed isEnabled onLoadMore={onLoadMore} />)

        observers[0]?.notify(true, false)
        expect(onLoadMore).not.toHaveBeenCalled()
        observers[0]?.notify(false, true)
        expect(onLoadMore).toHaveBeenCalledTimes(1)
    })

    test('꺼져 있으면 지켜보지 않고, 다시 켜면 이어서 부른다', () => {
        const onLoadMore = mock()
        const { rerender } = render(<Feed isEnabled={false} onLoadMore={onLoadMore} />)
        expect(observers).toHaveLength(0)

        rerender(<Feed isEnabled onLoadMore={onLoadMore} />)
        rerender(<Feed isEnabled={false} onLoadMore={onLoadMore} />)
        expect(observers).toHaveLength(1)
        expect(observers[0]?.disconnect).toHaveBeenCalledTimes(1)

        rerender(<Feed isEnabled onLoadMore={onLoadMore} />)
        expect(observers).toHaveLength(2)
    })

    test('함수가 바뀌어도 다시 지켜보지 않고 최신 함수를 부른다', () => {
        const [onFirst, onLatest] = [mock(), mock()]
        const { rerender } = render(<Feed isEnabled onLoadMore={onFirst} />)
        rerender(<Feed isEnabled onLoadMore={onLatest} />)

        observers[0]?.notify(true)

        expect(observers).toHaveLength(1)
        expect(onFirst).not.toHaveBeenCalled()
        expect(onLatest).toHaveBeenCalledTimes(1)
    })

    test('화면을 떠나면 관찰을 끊는다', () => {
        const { unmount } = render(<Feed isEnabled onLoadMore={mock()} />)
        unmount()

        expect(observers[0]?.disconnect).toHaveBeenCalledTimes(1)
    })
})
